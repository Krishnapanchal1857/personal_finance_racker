import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';

const register = async (name, email) =>
  (await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rdOK' })).body.token;
const client = (token) => ({
  post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${token}`).send(body),
  put: (url, body) => request(app).put(url).set('Authorization', `Bearer ${token}`).send(body),
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
  del: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
});
const budget = (category, amount, month = 12, year = 2026) => ({ category, amount, month, year });
const expense = (title, amount, category, date = '2026-12-05') => ({ title, amount, type: 'expense', category, date, description: '' });
const find = (res, category) => res.body.budgets.find((b) => b.category === category);

describe('budgets API', () => {
  let a;
  let b;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await Budget.init();
    await Transaction.init();
    a = client(await register('Alice', 'alice@example.com'));
    b = client(await register('Bob', 'bob@example.com'));
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('requires authentication', async () => {
    assert.equal((await request(app).get('/api/budgets')).status, 401);
    assert.equal((await request(app).post('/api/budgets').send(budget('Food', 100))).status, 401);
  });

  it('validates input', async () => {
    const bad = [
      budget('Salary', 1000), // income category
      budget('Nope', 1000),
      budget('Food', 0),
      budget('Food', -5),
      budget('Food', 10.5),
      budget('Food', '1000'),
      budget('Food', 1000, 13),
      budget('Food', 1000, 0),
      budget('Food', 1000, 12, 1999),
      { ...budget('Food', 1000), userId: '64b7f0c2a1b2c3d4e5f60718' },
      { category: 'Food', amount: 1000 },
    ];
    for (const body of bad) assert.equal((await a.post('/api/budgets', body)).status, 400, JSON.stringify(body));
  });

  it('creates budgets, rejects duplicates per category and month, but allows other months and users', async () => {
    const ok = await a.post('/api/budgets', budget('Food', 500000));
    assert.equal(ok.status, 201);
    assert.equal(ok.body.budget.spent, 0);
    assert.equal(ok.body.budget.status, 'ok');
    assert.equal((await a.post('/api/budgets', budget('Food', 700000))).status, 409);
    assert.equal((await a.post('/api/budgets', budget('Food', 500000, 11))).status, 201);
    assert.equal((await b.post('/api/budgets', budget('Food', 500000))).status, 201);
  });

  it('computes spent, remaining, percentage and status from expense transactions only', async () => {
    await a.post('/api/budgets', budget('Overall', 1000000));
    await a.post('/api/transactions', expense('Groceries', 350000, 'Food'));
    await a.post('/api/transactions', expense('Taxi', 100000, 'Transportation'));
    await a.post('/api/transactions', { title: 'Salary', amount: 9000000, type: 'income', category: 'Salary', date: '2026-12-01', description: '' });
    await a.post('/api/transactions', expense('Nov dinner', 999999, 'Food', '2026-11-30')); // other month

    const res = await a.get('/api/budgets?month=12&year=2026');
    assert.equal(res.status, 200);
    assert.equal(res.body.totalSpent, 450000);
    assert.deepEqual(res.body.budgets.map((x) => x.category), ['Overall', 'Food']); // Overall first
    const food = find(res, 'Food');
    assert.deepEqual([food.spent, food.remaining, food.percentage, food.status], [350000, 150000, 70, 'ok']);
    const overall = find(res, 'Overall');
    assert.deepEqual([overall.spent, overall.remaining, overall.percentage, overall.status], [450000, 550000, 45, 'ok']);
  });

  it('uses exact status thresholds: <80 ok, 80-100 warning, >100 exceeded', async () => {
    await a.post('/api/budgets', budget('Rent', 100000));
    let spent = 0;
    for (const [add, expected] of [[79999, 'ok'], [1, 'warning'], [19999, 'warning'], [1, 'warning'], [1, 'exceeded']]) {
      spent += add;
      await a.post('/api/transactions', expense(`Rent ${spent}`, add, 'Rent'));
      const rent = find(await a.get('/api/budgets?month=12&year=2026'), 'Rent');
      assert.equal(rent.spent, spent);
      assert.equal(rent.status, expected, `spent ${spent}`);
    }
    const rent = find(await a.get('/api/budgets?month=12&year=2026'), 'Rent');
    assert.equal(rent.remaining, -1);
    assert.equal(rent.percentage, 100);
  });

  it('returns budgetAlerts when a new expense puts a budget near or over its limit', async () => {
    await a.post('/api/budgets', budget('Travel', 100000));
    const quiet = await a.post('/api/transactions', expense('Bus', 10000, 'Travel'));
    assert.deepEqual(quiet.body.budgetAlerts, []);
    const warn = await a.post('/api/transactions', expense('Train', 75000, 'Travel'));
    assert.equal(warn.body.budgetAlerts.length, 1);
    assert.equal(warn.body.budgetAlerts[0].status, 'warning');
    const over = await a.post('/api/transactions', expense('Flight', 50000, 'Travel'));
    const travel = over.body.budgetAlerts.find((x) => x.category === 'Travel');
    assert.equal(travel.status, 'exceeded');
    assert.equal(travel.spent, 135000);
    // Month total is now ₹6,850.01 of the ₹10,000 overall budget (68.5%): not reported yet.
    assert.ok(!over.body.budgetAlerts.some((x) => x.category === 'Overall'));
    // An expense in an unbudgeted category still triggers the overall budget once the month passes 80%.
    const bills = await a.post('/api/transactions', expense('Electricity', 150000, 'Bills'));
    assert.deepEqual(bills.body.budgetAlerts.map((x) => [x.category, x.status]), [['Overall', 'warning']]);
    const income = await a.post('/api/transactions', { title: 'Gift', amount: 5000, type: 'income', category: 'Gifts', date: '2026-12-05', description: '' });
    assert.deepEqual(income.body.budgetAlerts, []);
  });

  it('recalculates after a transaction is edited or deleted', async () => {
    await a.post('/api/budgets', budget('Education', 200000));
    const t = (await a.post('/api/transactions', expense('Course', 150000, 'Education'))).body.transaction;
    assert.equal(find(await a.get('/api/budgets?month=12&year=2026'), 'Education').spent, 150000);
    await a.put(`/api/transactions/${t._id}`, expense('Course', 50000, 'Education'));
    assert.equal(find(await a.get('/api/budgets?month=12&year=2026'), 'Education').spent, 50000);
    await a.put(`/api/transactions/${t._id}`, expense('Course', 50000, 'Shopping')); // moved out of the category
    assert.equal(find(await a.get('/api/budgets?month=12&year=2026'), 'Education').spent, 0);
    await a.put(`/api/transactions/${t._id}`, expense('Course', 50000, 'Education'));
    await a.del(`/api/transactions/${t._id}`);
    assert.equal(find(await a.get('/api/budgets?month=12&year=2026'), 'Education').spent, 0);
  });

  it('edits a budget (amount and category), with duplicate protection', async () => {
    const id = find(await a.get('/api/budgets?month=12&year=2026'), 'Food')._id;
    const upd = await a.put(`/api/budgets/${id}`, budget('Food', 700000));
    assert.equal(upd.status, 200);
    assert.equal(upd.body.budget.amount, 700000);
    assert.equal(upd.body.budget.percentage, 50);
    assert.equal((await a.put(`/api/budgets/${id}`, budget('Rent', 700000))).status, 409); // Rent already budgeted this month
    assert.equal((await a.put(`/api/budgets/${id}`, budget('Food', 0))).status, 400);
  });

  it('isolates users: 404 on update/delete, separate lists and spending', async () => {
    const aliceFood = find(await a.get('/api/budgets?month=12&year=2026'), 'Food')._id;
    assert.equal((await b.put(`/api/budgets/${aliceFood}`, budget('Food', 1))).status, 404);
    assert.equal((await b.del(`/api/budgets/${aliceFood}`)).status, 404);
    assert.equal((await a.get('/api/budgets?month=12&year=2026')).body.budgets.some((x) => x._id === aliceFood), true);
    const bob = await b.get('/api/budgets?month=12&year=2026');
    assert.equal(bob.body.budgets.length, 1);
    assert.equal(bob.body.totalSpent, 0);
    assert.equal(bob.body.budgets[0].spent, 0, "Alice's spending never counts toward Bob's budget");
    assert.equal((await b.put('/api/budgets/not-an-id', budget('Food', 1))).status, 400);
  });

  it('deletes a budget', async () => {
    const id = find(await a.get('/api/budgets?month=12&year=2026'), 'Education')._id;
    assert.equal((await a.del(`/api/budgets/${id}`)).status, 200);
    assert.equal(find(await a.get('/api/budgets?month=12&year=2026'), 'Education'), undefined);
    assert.equal((await a.del(`/api/budgets/${id}`)).status, 404);
  });

  it('validates the list query and defaults to the current month', async () => {
    for (const q of ['month=12', 'year=2026', 'month=13&year=2026', 'month=x&year=2026', 'foo=1']) {
      assert.equal((await a.get(`/api/budgets?${q}`)).status, 400, q);
    }
    const res = await a.get('/api/budgets');
    assert.equal(res.status, 200);
    assert.equal(res.body.month, new Date().getUTCMonth() + 1);
  });
});
