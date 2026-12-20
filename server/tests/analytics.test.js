import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Transaction from '../models/Transaction.js';

const register = async (name, email) =>
  (await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rdOK' })).body.token;
const client = (token) => ({
  post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${token}`).send(body),
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
  del: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
});
const row = (title, amount, type, category, date) => ({ title, amount, type, category, date, description: '' });

describe('analytics summary', () => {
  let a;
  let b;
  let c;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await Transaction.init();
    a = client(await register('Alice', 'alice@example.com'));
    b = client(await register('Bob', 'bob@example.com'));
    c = client(await register('Cara', 'cara@example.com'));

    const rows = [
      row('Oct bill', 200000, 'expense', 'Bills', '2026-10-10'),
      row('Nov freelance', 800000, 'income', 'Freelancing', '2026-11-25'),
      row('Nov rent', 1500000, 'expense', 'Rent', '2026-11-01'),
      row('Nov metro', 50000, 'expense', 'Transportation', '2026-11-20'),
      row('Dec salary', 5000000, 'income', 'Salary', '2026-12-01'),
      row('Dec groceries', 120000, 'expense', 'Food', '2026-12-03'),
      row('Dec movie', 70000, 'expense', 'Entertainment', '2026-12-05'),
    ];
    for (const r of rows) await a.post('/api/transactions', r);
    // Bob has only current-month data, and a large amount that must never leak into Alice's numbers.
    await b.post('/api/transactions', row('Bob salary', 99999900, 'income', 'Salary', '2026-12-02'));
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('requires authentication and validates the month', async () => {
    assert.equal((await request(app).get('/api/analytics/summary')).status, 401);
    for (const m of ['2026-13', '2026-1', 'december', '2026-12-01']) {
      assert.equal((await a.get(`/api/analytics/summary?month=${m}`)).status, 400, m);
    }
    assert.equal((await a.get('/api/analytics/summary?foo=bar')).status, 400);
  });

  it('computes totals, monthly figures and percentage changes in paise', async () => {
    const { summary: s } = (await a.get('/api/analytics/summary?month=2026-12')).body;
    assert.deepEqual(s.totals, { income: 5800000, expense: 1940000, balance: 3860000, savings: 3860000 });
    assert.deepEqual(s.thisMonth, { income: 5000000, expense: 190000, net: 4810000, transactions: 3 });
    assert.deepEqual(s.lastMonth, { income: 800000, expense: 1550000, net: -750000, transactions: 3 });
    assert.equal(s.month, '2026-12');
    assert.equal(s.previousMonth, '2026-11');
    // balance before December = 800000 - 1750000 = -950000
    assert.equal(s.changes.balance, 506.3);
    assert.equal(s.changes.income, 525);
    assert.equal(s.changes.expense, -87.7);
    assert.equal(s.changes.savings, 741.3);
    assert.equal(s.savingsRate, 66.6);
    assert.deepEqual(s.topExpenseCategory, { category: 'Food', amount: 120000 });
  });

  it('reports null changes when there is not enough history', async () => {
    const { summary: s } = (await b.get('/api/analytics/summary?month=2026-12')).body;
    assert.equal(s.totals.income, 99999900);
    assert.deepEqual(s.changes, { balance: null, income: null, expense: null, savings: null });
    assert.equal(s.topExpenseCategory, null);
  });

  it('returns zeros (not errors) for a user with no transactions or a month with no data', async () => {
    const empty = (await c.get('/api/analytics/summary?month=2026-12')).body.summary;
    assert.deepEqual(empty.totals, { income: 0, expense: 0, balance: 0, savings: 0 });
    assert.equal(empty.savingsRate, null);
    const future = (await a.get('/api/analytics/summary?month=2027-03')).body.summary;
    assert.equal(future.thisMonth.net, 0);
    assert.equal(future.totals.balance, 3860000);
    assert.equal(future.changes.income, null);
  });

  it('defaults to the current month when none is given', async () => {
    const { summary: s } = (await a.get('/api/analytics/summary')).body;
    assert.match(s.month, /^\d{4}-\d{2}$/);
  });

  it('updates immediately after a transaction is added or deleted', async () => {
    const before = (await a.get('/api/analytics/summary?month=2026-12')).body.summary;
    const created = (await a.post('/api/transactions', row('Extra', 100000, 'expense', 'Food', '2026-12-10'))).body.transaction;
    const mid = (await a.get('/api/analytics/summary?month=2026-12')).body.summary;
    assert.equal(mid.totals.balance, before.totals.balance - 100000);
    assert.equal(mid.topExpenseCategory.amount, 220000);
    await a.del(`/api/transactions/${created._id}`);
    const after = (await a.get('/api/analytics/summary?month=2026-12')).body.summary;
    assert.equal(after.totals.balance, before.totals.balance);
  });
});
