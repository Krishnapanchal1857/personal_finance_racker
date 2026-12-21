import './setup-production.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';
import { assertEnv, env, isProduction } from '../config/env.js';
import { errorHandler } from '../middleware/errorHandler.js';

const withEnv = (vars, fn) => {
  const saved = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  Object.entries(vars).forEach(([k, v]) => (v === undefined ? delete process.env[k] : (process.env[k] = v)));
  try {
    return fn();
  } finally {
    Object.entries(saved).forEach(([k, v]) => (v === undefined ? delete process.env[k] : (process.env[k] = v)));
  }
};

describe('production behaviour', () => {
  it('runs in production mode and normalises the configured origin', () => {
    assert.equal(isProduction, true);
    assert.deepEqual(env.clientOrigins, ['https://app.example.com']);
  });

  it('allows the deployed frontend origin (despite the trailing slash in CLIENT_URL) and nothing else', async () => {
    const ok = await request(app).get('/api/health').set('Origin', 'https://app.example.com');
    assert.equal(ok.headers['access-control-allow-origin'], 'https://app.example.com');
    const localhost = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    assert.equal(localhost.headers['access-control-allow-origin'], undefined);
  });

  it('hides internal error details from clients on 5xx', () => {
    const res = { statusCode: 0, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    const original = console.error;
    console.error = () => {};
    errorHandler(new Error('connection to mongodb+srv://user:secret@cluster failed'), {}, res, () => {});
    console.error = original;
    assert.equal(res.statusCode, 500);
    assert.doesNotMatch(JSON.stringify(res.body), /mongodb|secret|cluster/);
  });

  it('still reports client errors (4xx) clearly', () => {
    const res = { statusCode: 0, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    const err = Object.assign(new Error('Transaction not found.'), { statusCode: 404 });
    errorHandler(err, {}, res, () => {});
    assert.equal(res.body.message, 'Transaction not found.');
  });

  describe('startup validation (assertEnv)', () => {
    const valid = { MONGODB_URI: 'mongodb://x', JWT_SECRET: 'x'.repeat(40), CLIENT_URL: 'https://app.example.com' };
    it('accepts a correct production configuration', () => withEnv(valid, () => assert.doesNotThrow(assertEnv)));
    it('requires MONGODB_URI and a strong JWT_SECRET', () => {
      withEnv({ ...valid, MONGODB_URI: undefined }, () => assert.throws(assertEnv, /MONGODB_URI/));
      withEnv({ ...valid, JWT_SECRET: 'short' }, () => assert.throws(assertEnv, /32 characters/));
    });
    it('requires CLIENT_URL in production instead of silently using localhost', () => {
      withEnv({ ...valid, CLIENT_URL: undefined }, () => assert.throws(assertEnv, /CLIENT_URL is required/));
    });
    it('rejects wildcard, path-bearing and plain-http origins', () => {
      withEnv({ ...valid, CLIENT_URL: '*' }, () => assert.throws(assertEnv, /invalid origin/));
      withEnv({ ...valid, CLIENT_URL: 'https://app.example.com/dashboard' }, () => assert.throws(assertEnv, /bare origin/));
      withEnv({ ...valid, CLIENT_URL: 'http://app.example.com' }, () => assert.throws(assertEnv, /https/));
    });
    it('allows http only for localhost (useful when testing a production build locally)', () => {
      withEnv({ ...valid, CLIENT_URL: 'http://localhost:5173' }, () => assert.doesNotThrow(assertEnv));
    });
  });
});
