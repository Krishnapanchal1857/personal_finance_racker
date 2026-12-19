import './setup.js';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';

const creds = { name: 'Asha Rao', email: 'asha@example.com', password: 'Passw0rdOK' };
let token;

describe('auth API', () => {
  before(async () => {
    await connectDB();
    await mongoose.connection.dropDatabase();
    await User.init();
  });
  after(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('registers a user and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...creds, email: ' ASHA@Example.com ' });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'asha@example.com');
    assert.equal(res.body.user.password, undefined);
    token = res.body.token;
  });

  it('stores only a bcrypt hash', async () => {
    const user = await User.findOne({ email: creds.email }).select('+password');
    assert.notEqual(user.password, creds.password);
    assert.match(user.password, /^\$2[aby]\$12\$/);
  });

  it('rejects duplicate emails with 409', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    assert.equal(res.status, 409);
  });

  it('validates input (weak password, bad email, unknown fields)', async () => {
    const weak = await request(app).post('/api/auth/register').send({ ...creds, email: 'b@example.com', password: 'short' });
    assert.equal(weak.status, 400);
    const noNumber = await request(app).post('/api/auth/register').send({ ...creds, email: 'b@example.com', password: 'onlyletters' });
    assert.equal(noNumber.status, 400);
    const badEmail = await request(app).post('/api/auth/register').send({ ...creds, email: 'nope' });
    assert.equal(badEmail.status, 400);
    const extra = await request(app).post('/api/auth/register').send({ ...creds, email: 'c@example.com', role: 'admin' });
    assert.equal(extra.status, 400);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it('gives the same error for wrong password and unknown email', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'Wrong1234' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Wrong1234' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  });

  it('protects /me', async () => {
    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    assert.equal((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}x`)).status, 401);
    const ok = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, creds.email);
  });

  it('updates profile and enforces email uniqueness / currency list', async () => {
    const auth = (r) => r.set('Authorization', `Bearer ${token}`);
    const ok = await auth(request(app).put('/api/auth/me')).send({ name: 'Asha R', currency: 'USD' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.currency, 'USD');
    await request(app).post('/api/auth/register').send({ name: 'Other', email: 'other@example.com', password: 'Passw0rdOK' });
    const clash = await auth(request(app).put('/api/auth/me')).send({ email: 'other@example.com' });
    assert.equal(clash.status, 409);
    const badCurrency = await auth(request(app).put('/api/auth/me')).send({ currency: 'XYZ' });
    assert.equal(badCurrency.status, 400);
    const empty = await auth(request(app).put('/api/auth/me')).send({});
    assert.equal(empty.status, 400);
  });

  it('changes password, invalidates the old token and issues a new one', async () => {
    const auth = (r, t = token) => r.set('Authorization', `Bearer ${t}`);
    const wrong = await auth(request(app).put('/api/auth/password')).send({ currentPassword: 'Nope12345', newPassword: 'NewPassw0rd' });
    assert.equal(wrong.status, 400);

    await new Promise((r) => setTimeout(r, 1100)); // JWT iat has 1s resolution
    const ok = await auth(request(app).put('/api/auth/password')).send({ currentPassword: creds.password, newPassword: 'NewPassw0rd' });
    assert.equal(ok.status, 200);

    assert.equal((await auth(request(app).get('/api/auth/me'))).status, 401);
    assert.equal((await auth(request(app).get('/api/auth/me'), ok.body.token)).status, 200);
    const relogin = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'NewPassw0rd' });
    assert.equal(relogin.status, 200);
  });
});
