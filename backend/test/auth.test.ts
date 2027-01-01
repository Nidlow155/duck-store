import { SignJWT } from 'jose';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ducks, users } from '../src/db/schema.js';
import { MAX_FAILED_LOGINS } from '../src/modules/auth/auth.routes.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { TokenService } from '../src/modules/auth/token.js';
import { createTestApp, tokenFor } from './app.js';
import { clear, createTestDatabase } from './database.js';

const { db, close } = createTestDatabase();
const credentials = { username: 'sam', password: 'correct-password' };
const newDuck = { color: 'Red', size: 'Large', price: 20, quantity: 10 };

let app: ReturnType<typeof createTestApp>;

beforeEach(async () => {
  await clear(db);
  const passwordHash = await hashPassword(credentials.password);
  await db.insert(users).values({ username: 'sam', passwordHash, role: 'staff' });
  // A new app each time also resets the failed login count.
  app = createTestApp(db);
});
afterAll(close);

describe('logging in and out', () => {
  it('starts a cookie session that page scripts cannot read, and ends it', async () => {
    const browser = request.agent(app);
    const login = await browser.post('/api/auth/login').send(credentials);
    expect(login.status).toBe(200);
    expect(login.body.user).toEqual({ id: expect.any(Number), username: 'sam', role: 'staff' });
    expect(login.headers['set-cookie']?.[0]).toMatch(/HttpOnly.*SameSite=Strict/);

    const session = () => browser.get('/api/auth/session');
    expect((await session()).body).toEqual({ user: login.body.user });
    expect((await browser.post('/api/ducks').send(newDuck)).status).toBe(201);

    expect((await browser.post('/api/auth/logout')).status).toBe(204);
    expect((await session()).body).toEqual({ user: null });
    expect((await browser.post('/api/ducks').send(newDuck)).status).toBe(401);
  });

  it('returns a token that works as a bearer token', async () => {
    const { body } = await request(app).post('/api/auth/login').send(credentials);
    const res = await request(app).post('/api/ducks').auth(body.token, { type: 'bearer' }).send(newDuck);
    expect(res.status).toBe(201);
  });

  it('gives the same answer for a wrong password and an unknown user', async () => {
    const logIn = (body: object) => request(app).post('/api/auth/login').send(body);
    const wrongPassword = await logIn({ ...credentials, password: 'nope' });
    const unknownUser = await logIn({ ...credentials, username: 'nobody' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  it('blocks logins after too many failures', async () => {
    const logIn = (password: string) =>
      request(app).post('/api/auth/login').send({ ...credentials, password });
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) expect((await logIn('nope')).status).toBe(401);
    expect((await logIn(credentials.password)).status).toBe(429);
  });
});

describe('permissions', () => {
  const statuses = async (token?: string) => {
    const [{ insertId: id }] = await db.insert(ducks).values({ ...newDuck, color: 'Red' as const, size: 'Large' as const });
    const send = (method: 'get' | 'post' | 'patch' | 'delete', path: string, body?: object) => {
      const req = request(app)[method](path);
      if (token) req.auth(token, { type: 'bearer' });
      return req.send(body).then((res) => res.status);
    };
    return {
      list: await send('get', '/api/ducks'),
      order: await send('post', '/api/orders', {
        color: 'Red',
        size: 'Large',
        quantity: 1,
        country: 'USA',
        shippingMode: 'Sea',
      }),
      add: await send('post', '/api/ducks', { ...newDuck, color: 'Green' }),
      edit: await send('patch', `/api/ducks/${id}`, { quantity: 5 }),
      delete: await send('delete', `/api/ducks/${id}`),
    };
  };

  const open = { list: 200, order: 201 };

  it('lets anyone view ducks and place orders, but not change ducks', async () => {
    expect(await statuses()).toEqual({ ...open, add: 401, edit: 401, delete: 401 });
  });

  it('lets staff add and edit, but not delete', async () => {
    expect(await statuses(await tokenFor('staff'))).toEqual({ ...open, add: 201, edit: 200, delete: 403 });
  });

  it('lets admins do everything', async () => {
    expect(await statuses(await tokenFor('admin'))).toEqual({ ...open, add: 201, edit: 200, delete: 204 });
  });

  it('rejects tokens that are forged, expired or malformed', async () => {
    const admin = { id: 1, username: 'admin', role: 'admin' } as const;
    const forged = await new TokenService('another-secret').sign(admin);
    const expired = await new SignJWT({ username: 'admin', role: 'admin' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('1')
      .setExpirationTime('-1m')
      .sign(new TextEncoder().encode('test-secret'));

    for (const token of [forged, expired, 'not-a-token']) {
      const res = await request(app).post('/api/ducks').auth(token, { type: 'bearer' }).send(newDuck);
      expect(res.status).toBe(401);
    }
  });
});
