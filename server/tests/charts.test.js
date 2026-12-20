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
});
const row = (title, amount, type, category, date) => ({ title, amount, type, category, date, description: '' });

describe('chart analytics', () => {
  let a;
  let empty;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await Transaction.init();
    a = client(await register('Alice', 'alice@example.com'));
    const bob = client(await register('Bob', 'bob@example.com'));
    empty = client(await register('Cara', 'cara@example.com'));
    const rows = [
      row('Oct bill', 200000, 'expense', 'Bills', '2026-10-10'),
      row('Nov rent', 1500000, 'expense', 'Rent', '2026-11-01'),
      row('Nov metro', 50000, 'expense', 'Transportation', '2026-11-20'),
      row('Nov freelance', 800000, 'income', 'Freelancing', '2026-11-25'),
      row('Dec salary', 5000000, 'income', 'Salary', '2026-12-01'),
      row('Dec groceries', 120000, 'expense', 'Food', '2026-12-03'),
      row('Dec movie', 70000, 'expense', 'Entertainment', '2026-12-05'),
      row('Dec snacks', 30000, 'expense', 'Food', '2026-12-08'),
    ];
    for (const r of rows) await a.post('/api/transactions', r);
    await bob.post('/api/transactions', row('Bob huge', 99999900, 'expense', 'Travel', '2026-12-02'));
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('requires authentication', async () => {
    for (const path of ['category-expenses', 'monthly-trends', 'balance-trends']) {
      assert.equal((await request(app).get(`/api/analytics/${path}`)).status, 401, path);
    }
  });

  describe('category-expenses', () => {
    it('groups expenses by category with percentages, largest first, ignoring income and other users', async () => {
      const res = (await a.get('/api/analytics/category-expenses')).body;
      assert.equal(res.total, 1970000);
      assert.deepEqual(res.categories.map((c) => [c.category, c.amount, c.percentage]), [
        ['Rent', 1500000, 76.1], ['Bills', 200000, 10.2], ['Food', 150000, 7.6], ['Entertainment', 70000, 3.6], ['Transportation', 50000, 2.5],
      ]);
      assert.equal(res.categories.find((c) => c.category === 'Food').count, 2);
    });
    it('filters by inclusive date range', async () => {
      const res = (await a.get('/api/analytics/category-expenses?from=2026-12-01&to=2026-12-08')).body;
      assert.equal(res.total, 220000);
      assert.deepEqual(res.categories.map((c) => [c.category, c.percentage]), [['Food', 68.2], ['Entertainment', 31.8]]);
      const edge = (await a.get('/api/analytics/category-expenses?from=2026-12-08&to=2026-12-08')).body;
      assert.equal(edge.total, 30000);
    });
    it('returns an empty result for users or ranges with no expenses', async () => {
      assert.deepEqual((await empty.get('/api/analytics/category-expenses')).body, { success: true, total: 0, categories: [] });
      assert.equal((await a.get('/api/analytics/category-expenses?from=2030-01-01&to=2030-01-31')).body.total, 0);
    });
    it('validates the range', async () => {
      assert.equal((await a.get('/api/analytics/category-expenses?from=2026-12-09&to=2026-12-01')).status, 400);
      assert.equal((await a.get('/api/analytics/category-expenses?from=bad')).status, 400);
      assert.equal((await a.get('/api/analytics/category-expenses?x=1')).status, 400);
    });
  });

  describe('monthly-trends', () => {
    it('returns income/expense/net per month, oldest first', async () => {
      const { months } = (await a.get('/api/analytics/monthly-trends?months=3&month=2026-12')).body;
      assert.deepEqual(months, [
        { month: '2026-10', income: 0, expense: 200000, net: -200000 },
        { month: '2026-11', income: 800000, expense: 1550000, net: -750000 },
        { month: '2026-12', income: 5000000, expense: 220000, net: 4780000 },
      ]);
    });
    it('zero-fills empty months and defaults to six', async () => {
      const { months } = (await a.get('/api/analytics/monthly-trends?month=2026-12')).body;
      assert.equal(months.length, 6);
      assert.deepEqual(months.slice(0, 3).map((m) => [m.month, m.income, m.expense]), [['2026-07', 0, 0], ['2026-08', 0, 0], ['2026-09', 0, 0]]);
    });
    it('handles year boundaries and empty users', async () => {
      const { months } = (await a.get('/api/analytics/monthly-trends?months=3&month=2026-01')).body;
      assert.deepEqual(months.map((m) => m.month), ['2025-11', '2025-12', '2026-01']);
      const none = (await empty.get('/api/analytics/monthly-trends')).body.months;
      assert.equal(none.length, 6);
      assert.ok(none.every((m) => m.income === 0 && m.expense === 0));
    });
    it('validates parameters', async () => {
      for (const q of ['months=0', 'months=25', 'months=abc', 'month=2026-13', 'x=1']) {
        assert.equal((await a.get(`/api/analytics/monthly-trends?${q}`)).status, 400, q);
      }
    });
  });

  describe('balance-trends', () => {
    it('builds a daily running balance that starts from the true opening balance', async () => {
      const res = (await a.get('/api/analytics/balance-trends?from=2026-11-28&to=2026-12-02')).body;
      assert.equal(res.openingBalance, -950000);
      assert.deepEqual(res.points.map((p) => [p.date, p.balance]), [
        ['2026-11-28', -950000], ['2026-11-29', -950000], ['2026-11-30', -950000], ['2026-12-01', 4050000], ['2026-12-02', 4050000],
      ]);
      assert.equal(res.closingBalance, 4050000);
      assert.equal(res.hasData, true);
    });
    it('ends at the sum of all transactions when the range covers them', async () => {
      const res = (await a.get('/api/analytics/balance-trends?from=2026-10-01&to=2026-12-31')).body;
      assert.equal(res.openingBalance, 0);
      assert.equal(res.closingBalance, 5800000 - 1970000);
      assert.equal(res.points.length, 92);
    });
    it('defaults to roughly six months ending today', async () => {
      const res = (await a.get('/api/analytics/balance-trends')).body;
      assert.equal(res.to, new Date().toISOString().slice(0, 10));
      assert.match(res.from, /^\d{4}-\d{2}-01$/);
      assert.ok(res.points.length >= 151 && res.points.length <= 185);
    });
    it('reports no data for empty users and never leaks other users', async () => {
      const res = (await empty.get('/api/analytics/balance-trends?from=2026-12-01&to=2026-12-03')).body;
      assert.equal(res.hasData, false);
      assert.deepEqual(res.points.map((p) => p.balance), [0, 0, 0]);
      const alice = (await a.get('/api/analytics/balance-trends?from=2026-12-01&to=2026-12-03')).body;
      assert.ok(alice.points.every((p) => p.balance < 90000000));
    });
    it('validates range', async () => {
      assert.equal((await a.get('/api/analytics/balance-trends?from=2026-12-09&to=2026-12-01')).status, 400);
      assert.equal((await a.get('/api/analytics/balance-trends?from=2020-01-01&to=2026-12-01')).status, 400);
      assert.equal((await a.get('/api/analytics/balance-trends?bad=1')).status, 400);
    });
  });
});
