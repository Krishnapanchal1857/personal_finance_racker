import './setup-ratelimit.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';

describe('rate limiting (limits lowered to auth=5, api=15 for this suite)', () => {
  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('throttles repeated login attempts with 429, a JSON message and rate-limit headers', async () => {
    const statuses = [];
    let last;
    for (let i = 0; i < 6; i += 1) {
      last = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'WrongPass1' });
      statuses.push(last.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
    assert.match(last.body.message, /Too many attempts/);
    assert.ok(last.headers['ratelimit'] || last.headers['ratelimit-policy'], 'standard RateLimit headers present');
    assert.ok(last.headers['retry-after']);
  });

  it('keeps blocking while the window is open, even with correct input shape', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rdOK' });
    assert.equal(res.status, 429);
  });

  it('applies a broader limit to the whole API', async () => {
    const statuses = [];
    for (let i = 0; i < 20; i += 1) statuses.push((await request(app).get('/api/health')).status);
    assert.equal(statuses.filter((s) => s === 200).length, 15 - 6 - 1, 'budget already used by the earlier requests in this suite');
    assert.ok(statuses.includes(429));
  });
});
