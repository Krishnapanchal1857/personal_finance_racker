import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Transaction from '../models/Transaction.js';

const register = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rdOK' });
  return res.body.token;
};
const api = (token) => ({
  post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${token}`).send(body),
  put: (url, body) => request(app).put(url).set('Authorization', `Bearer ${token}`).send(body),
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
  del: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
});

const tx = (over = {}) => ({
  title: 'Lunch', amount: 25000, type: 'expense', category: 'Food', date: '2026-12-10', description: '', ...over,
});

describe('transactions API', () => {
  let a;
  let b;
  let created;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await Transaction.init();
    a = api(await register('Alice', 'alice@example.com'));
    b = api(await register('Bob', 'bob@example.com'));
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('requires authentication', async () => {
    assert.equal((await request(app).get('/api/transactions')).status, 401);
    assert.equal((await request(app).post('/api/transactions').send(tx())).status, 401);
  });

  it('creates a transaction owned by the caller (userId from the token, not the body)', async () => {
    const res = await a.post('/api/transactions', tx({ description: ' team lunch ' }));
    assert.equal(res.status, 201);
    created = res.body.transaction;
    assert.equal(created.amount, 25000);
    assert.equal(created.description, 'team lunch');
    assert.equal(created.date, '2026-12-10T00:00:00.000Z');
    const stored = await Transaction.findById(created._id);
    assert.equal(String(stored.userId), String((await a.get('/api/auth/me')).body.user._id));

    const spoof = await a.post('/api/transactions', { ...tx(), userId: '64b7f0c2a1b2c3d4e5f60718' });
    assert.equal(spoof.status, 400, 'unknown fields are rejected');
  });

  it('rejects invalid data', async () => {
    const bad = [
      tx({ title: '   ' }),
      tx({ amount: 0 }),
      tx({ amount: -5 }),
      tx({ amount: 12.5 }),
      tx({ amount: '100' }),
      tx({ type: 'transfer' }),
      tx({ category: 'Salary' }), // income category on an expense
      tx({ type: 'income', category: 'Food' }),
      tx({ date: '2026-02-31' }),
      tx({ date: 'yesterday' }),
      tx({ date: '1999-01-01' }),
      tx({ description: 'x'.repeat(501) }),
    ];
    for (const body of bad) {
      const res = await a.post('/api/transactions', body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  it('gets, updates and deletes own transaction', async () => {
    const got = await a.get(`/api/transactions/${created._id}`);
    assert.equal(got.status, 200);

    const upd = await a.put(`/api/transactions/${created._id}`, tx({ title: 'Dinner', amount: 99999, type: 'expense', category: 'Food' }));
    assert.equal(upd.status, 200);
    assert.equal(upd.body.transaction.title, 'Dinner');
    assert.equal(upd.body.transaction.amount, 99999);

    const invalid = await a.put(`/api/transactions/${created._id}`, tx({ type: 'income', category: 'Food' }));
    assert.equal(invalid.status, 400);

    const del = await a.del(`/api/transactions/${created._id}`);
    assert.equal(del.status, 200);
    assert.equal((await a.get(`/api/transactions/${created._id}`)).status, 404);
  });

  it('isolates users: others get 404 for read, update and delete, and never see them in lists', async () => {
    const mine = (await a.post('/api/transactions', tx({ title: 'Alice private' }))).body.transaction;
    assert.equal((await b.get(`/api/transactions/${mine._id}`)).status, 404);
    assert.equal((await b.put(`/api/transactions/${mine._id}`, tx({ title: 'hacked' }))).status, 404);
    assert.equal((await b.del(`/api/transactions/${mine._id}`)).status, 404);
    assert.equal((await b.get('/api/transactions')).body.pagination.total, 0);
    const still = await Transaction.findById(mine._id);
    assert.equal(still.title, 'Alice private');
  });

  it('handles malformed ids safely', async () => {
    assert.equal((await a.get('/api/transactions/not-an-id')).status, 400);
  });

  describe('listing', () => {
    before(async () => {
      await Transaction.deleteMany({});
      const rows = [
        tx({ title: 'Salary Dec', amount: 5000000, type: 'income', category: 'Salary', date: '2026-12-01' }),
        tx({ title: 'Groceries', amount: 120000, category: 'Food', date: '2026-12-03' }),
        tx({ title: 'Metro card', amount: 50000, category: 'Transportation', date: '2026-11-20' }),
        tx({ title: 'Freelance logo', amount: 800000, type: 'income', category: 'Freelancing', date: '2026-11-25' }),
        tx({ title: 'Rent (Nov)', amount: 1500000, category: 'Rent', date: '2026-11-01' }),
        tx({ title: 'Movie night', amount: 70000, category: 'Entertainment', date: '2026-12-05' }),
      ];
      for (const r of rows) await a.post('/api/transactions', r);
    });

    it('sorts newest and oldest first', async () => {
      const newest = (await a.get('/api/transactions')).body.items.map((t) => t.title);
      assert.equal(newest[0], 'Movie night');
      const oldest = (await a.get('/api/transactions?sort=oldest')).body.items.map((t) => t.title);
      assert.equal(oldest[0], 'Rent (Nov)');
    });

    it('filters by type, category and date range', async () => {
      assert.equal((await a.get('/api/transactions?type=income')).body.pagination.total, 2);
      assert.equal((await a.get('/api/transactions?category=Food')).body.pagination.total, 1);
      assert.equal((await a.get('/api/transactions?from=2026-12-01&to=2026-12-03')).body.pagination.total, 2);
      assert.equal((await a.get('/api/transactions?from=2026-12-05')).body.pagination.total, 1);
      assert.equal((await a.get('/api/transactions?type=expense&category=Food&from=2026-12-01')).body.pagination.total, 1);
    });

    it('searches titles case-insensitively and treats input literally (no regex injection)', async () => {
      assert.equal((await a.get('/api/transactions?search=groc')).body.pagination.total, 1);
      assert.equal((await a.get('/api/transactions?search=.*')).body.pagination.total, 0);
      assert.equal((await a.get('/api/transactions?search=(Nov)')).body.pagination.total, 1);
    });

    it('paginates', async () => {
      const p1 = (await a.get('/api/transactions?limit=4&page=1')).body;
      assert.equal(p1.items.length, 4);
      assert.deepEqual(p1.pagination, { page: 1, limit: 4, total: 6, pages: 2 });
      const p2 = (await a.get('/api/transactions?limit=4&page=2')).body;
      assert.equal(p2.items.length, 2);
    });

    it('validates query parameters', async () => {
      for (const q of ['type=transfer', 'limit=1000', 'page=0', 'category=Nope', 'from=2026-12-05&to=2026-12-01', 'foo=bar']) {
        assert.equal((await a.get(`/api/transactions?${q}`)).status, 400, q);
      }
    });
  });
});
