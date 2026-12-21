import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import { parseOrigins } from '../config/env.js';

const SECRET = process.env.JWT_SECRET;
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const creds = { name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rdOK' };

describe('security', () => {
  let token;
  let userId;

  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await User.init();
    const res = await request(app).post('/api/auth/register').send(creds);
    token = res.body.token;
    userId = res.body.user._id;
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  describe('authorization sweep: every private endpoint rejects anonymous requests', () => {
    const id = '64b7f0c2a1b2c3d4e5f60718';
    const endpoints = [
      ['get', '/api/auth/me'], ['put', '/api/auth/me'], ['put', '/api/auth/password'],
      ['post', '/api/transactions'], ['get', '/api/transactions'], ['get', `/api/transactions/${id}`], ['put', `/api/transactions/${id}`], ['delete', `/api/transactions/${id}`],
      ['post', '/api/budgets'], ['get', '/api/budgets'], ['put', `/api/budgets/${id}`], ['delete', `/api/budgets/${id}`],
      ['get', '/api/analytics/summary'], ['get', '/api/analytics/category-expenses'], ['get', '/api/analytics/monthly-trends'], ['get', '/api/analytics/balance-trends'],
    ];
    for (const [method, path] of endpoints) {
      it(`${method.toUpperCase()} ${path} -> 401`, async () => {
        assert.equal((await request(app)[method](path).send({})).status, 401);
      });
    }
    it('public endpoints stay public', async () => {
      assert.equal((await request(app).get('/api/health')).status, 200);
    });
  });

  describe('token forgery', () => {
    const me = (t) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${t}`);

    it('accepts a genuine token (control)', async () => assert.equal((await me(token)).status, 200));
    it('rejects alg=none tokens', async () => {
      const forged = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: userId, iat: Math.floor(Date.now() / 1000) })}.`;
      assert.equal((await me(forged)).status, 401);
    });
    it('rejects tokens signed with a different secret', async () => {
      assert.equal((await me(jwt.sign({ sub: userId }, 'another-secret-another-secret-another-1234'))).status, 401);
    });
    it('rejects tokens signed with another algorithm (HS512)', async () => {
      assert.equal((await me(jwt.sign({ sub: userId }, SECRET, { algorithm: 'HS512' }))).status, 401);
    });
    it('rejects expired tokens', async () => {
      assert.equal((await me(jwt.sign({ sub: userId }, SECRET, { algorithm: 'HS256', expiresIn: -10 }))).status, 401);
    });
    it('rejects a valid token for a user that no longer exists', async () => {
      assert.equal((await me(jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, SECRET, { algorithm: 'HS256' }))).status, 401);
    });
    it('rejects a token whose subject is not an id', async () => {
      assert.equal((await me(jwt.sign({ sub: { $ne: null } }, SECRET, { algorithm: 'HS256' }))).status, 401);
    });
    it('rejects malformed Authorization headers', async () => {
      for (const header of ['', 'Bearer', 'Bearer ', `Basic ${token}`, token]) {
        const res = await request(app).get('/api/auth/me').set('Authorization', header);
        assert.equal(res.status, 401, JSON.stringify(header));
      }
    });
  });

  describe('NoSQL / operator injection', () => {
    it('login rejects operator objects instead of treating them as queries', async () => {
      for (const body of [
        { email: { $gt: '' }, password: { $gt: '' } },
        { email: { $ne: null }, password: 'x' },
        { email: creds.email, password: { $ne: '' } },
      ]) {
        assert.equal((await request(app).post('/api/auth/login').send(body)).status, 400, JSON.stringify(body));
      }
    });
    it('register and profile reject non-string fields', async () => {
      assert.equal((await request(app).post('/api/auth/register').send({ name: { $ne: 1 }, email: 'x@example.com', password: 'Passw0rdOK' })).status, 400);
      const res = await request(app).put('/api/auth/me').set('Authorization', `Bearer ${token}`).send({ email: { $ne: creds.email } });
      assert.equal(res.status, 400);
    });
    it('query strings cannot smuggle operators', async () => {
      const auth = (url) => request(app).get(url).set('Authorization', `Bearer ${token}`);
      for (const url of [
        '/api/transactions?type[$ne]=income', '/api/transactions?search[$regex]=.*', '/api/transactions?category[$gt]=',
        '/api/budgets?month[$gt]=0&year=2026', '/api/analytics/summary?month[$ne]=x',
      ]) {
        assert.equal((await auth(url)).status, 400, url);
      }
    });
    it('transaction fields reject objects', async () => {
      const res = await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`)
        .send({ title: { $ne: 1 }, amount: 100, type: 'expense', category: 'Food', date: '2026-12-01' });
      assert.equal(res.status, 400);
    });
  });

  describe('mass assignment and prototype pollution', () => {
    it('profile update cannot touch password, ids or roles', async () => {
      for (const body of [{ password: 'Hacked123' }, { _id: '64b7f0c2a1b2c3d4e5f60718' }, { role: 'admin' }, { passwordChangedAt: '2000-01-01' }]) {
        const res = await request(app).put('/api/auth/me').set('Authorization', `Bearer ${token}`).send(body);
        assert.equal(res.status, 400, JSON.stringify(body));
      }
      const stored = await User.findById(userId).select('+password');
      assert.ok(await stored.comparePassword(creds.password), 'password unchanged');
    });
    it('rejects __proto__ / constructor payloads without polluting Object.prototype', async () => {
      const payload = '{"name":"Eve Evil","email":"eve@example.com","password":"Passw0rdOK","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}}}';
      const res = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send(payload);
      assert.equal(res.status, 400);
      assert.equal({}.polluted, undefined);
    });
  });

  describe('request hygiene', () => {
    it('malformed JSON -> 400, oversized body -> 413, unknown route -> JSON 404', async () => {
      assert.equal((await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ')).status, 400);
      const big = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x'.repeat(20000) });
      assert.equal(big.status, 413);
      const nf = await request(app).get('/api/does-not-exist');
      assert.equal(nf.status, 404);
      assert.match(nf.headers['content-type'], /json/);
    });
    it('error responses never include stack traces or internals', async () => {
      const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
      assert.doesNotMatch(JSON.stringify(res.body), /at .*\.js|node_modules|MongoServerError/);
    });
    it('login failures are indistinguishable for unknown email vs wrong password', async () => {
      const a = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'WrongPass1' });
      const b = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'WrongPass1' });
      assert.deepEqual([a.status, a.body], [b.status, b.body]);
    });
    it('never returns password hashes from any endpoint', async () => {
      const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      const login = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
      for (const res of [me, login]) assert.doesNotMatch(JSON.stringify(res.body), /\$2[aby]\$|"password"/);
    });
  });

  describe('headers and CORS', () => {
    it('sets security headers and hides the framework', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.headers['x-content-type-options'], 'nosniff');
      assert.ok(res.headers['strict-transport-security']);
      assert.ok(res.headers['content-security-policy']);
      assert.ok(res.headers['x-frame-options'] || /frame-ancestors/.test(res.headers['content-security-policy']));
      assert.equal(res.headers['x-powered-by'], undefined);
    });
    it('marks API responses as non-cacheable (private financial data)', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      assert.equal(res.headers['cache-control'], 'no-store');
    });
    it('allows the configured origin and gives unknown origins no CORS grant', async () => {
      const good = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
      assert.equal(good.headers['access-control-allow-origin'], 'http://localhost:5173');
      const evil = await request(app).get('/api/health').set('Origin', 'https://evil.example');
      assert.equal(evil.status, 200);
      assert.equal(evil.headers['access-control-allow-origin'], undefined);
    });
    it('answers preflight for the allowed origin only', async () => {
      const ok = await request(app).options('/api/transactions').set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST').set('Access-Control-Request-Headers', 'authorization,content-type');
      assert.equal(ok.status, 204);
      assert.match(ok.headers['access-control-allow-headers'], /authorization/i);
      const bad = await request(app).options('/api/transactions').set('Origin', 'https://evil.example').set('Access-Control-Request-Method', 'POST');
      assert.equal(bad.headers['access-control-allow-origin'], undefined);
    });
    it('normalises CLIENT_URL entries (trailing slashes, spaces, several origins)', () => {
      assert.deepEqual(parseOrigins('https://app.example.com/, https://staging.example.com//'), ['https://app.example.com', 'https://staging.example.com']);
      assert.deepEqual(parseOrigins(undefined), ['http://localhost:5173']);
    });
  });
});
