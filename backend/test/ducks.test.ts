import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ducks } from '../src/db/schema.js';
import { createTestApp, tokenFor } from './app.js';
import { clear, createTestDatabase } from './database.js';

const { db, close } = createTestDatabase();
const api = request.agent(createTestApp(db)).auth(await tokenFor('admin'), { type: 'bearer' });
const redLarge = { color: 'Red', size: 'Large', price: 20.1, quantity: 100 };

const add = async (overrides = {}) =>
  (await api.post('/api/ducks').send({ ...redLarge, ...overrides })).body;

beforeEach(() => clear(db));
afterAll(close);

describe('POST /api/ducks', () => {
  it('creates a duck', async () => {
    const res = await api.post('/api/ducks').send(redLarge);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), ...redLarge, deleted: false });
  });

  it('adds the quantity to a duck with the same color, size and price', async () => {
    const existing = await add();
    const res = await api.post('/api/ducks').send({ ...redLarge, quantity: 50 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...existing, quantity: 150 });
    expect((await api.get('/api/ducks')).body).toHaveLength(1);
  });

  it('creates a separate duck when the price differs', async () => {
    const existing = await add();
    const res = await api.post('/api/ducks').send({ ...redLarge, price: 22 });
    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe(existing.id);
  });

  it('creates a new duck when the only match is deleted', async () => {
    const deleted = await add();
    await api.delete(`/api/ducks/${deleted.id}`);
    const res = await api.post('/api/ducks').send({ ...redLarge, quantity: 5 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ quantity: 5 });
    expect(res.body.id).not.toBe(deleted.id);
  });

  it('keeps every quantity when the same duck is added concurrently', async () => {
    await Promise.all(Array.from({ length: 8 }, () => add({ quantity: 10 })));
    expect((await api.get('/api/ducks')).body).toMatchObject([{ quantity: 80 }]);
  });

  it.each([
    ['unknown color', { color: 'Blue' }, 'color'],
    ['unknown size', { size: 'Huge' }, 'size'],
    ['zero price', { price: 0 }, 'price'],
    ['negative price', { price: -5 }, 'price'],
    ['price over the maximum', { price: 100_000 }, 'price'],
    ['fractions of a cent', { price: 1.999 }, 'price'],
    ['zero quantity', { quantity: 0 }, 'quantity'],
    ['negative quantity', { quantity: -5 }, 'quantity'],
    ['quantity over the maximum', { quantity: 1_000_001 }, 'quantity'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
  ])('rejects %s', async (_name, overrides, field) => {
    const res = await api.post('/api/ducks').send({ ...redLarge, ...overrides });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_ERROR', details: [{ field }] });
  });

  it('refuses to add more than the maximum to an existing duck', async () => {
    await add({ quantity: 999_999 });
    const res = await api.post('/api/ducks').send({ ...redLarge, quantity: 2 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('QUANTITY_TOO_LARGE');
    expect((await api.get('/api/ducks')).body).toMatchObject([{ quantity: 999_999 }]);
  });

  it('refuses oversized requests', async () => {
    const res = await api.post('/api/ducks').send({ ...redLarge, color: 'x'.repeat(20_000) });
    expect(res.status).toBe(413);
  });

  it('reports malformed JSON as a client error', async () => {
    const res = await api.post('/api/ducks').type('json').send('{oops');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('GET /api/ducks', () => {
  it('lists active ducks by quantity, highest first', async () => {
    await add({ color: 'Red', quantity: 5 });
    await add({ color: 'Green', quantity: 50 });
    await add({ color: 'Black', quantity: 20 });
    const deleted = await add({ color: 'Yellow', quantity: 99 });
    await api.delete(`/api/ducks/${deleted.id}`);

    const res = await api.get('/api/ducks');
    expect(res.body.map((duck: { color: string }) => duck.color)).toEqual(['Green', 'Black', 'Red']);
  });

  it('returns one duck, or 404', async () => {
    const duck = await add();
    expect((await api.get(`/api/ducks/${duck.id}`)).body).toEqual(duck);
    expect((await api.get(`/api/ducks/${duck.id + 1}`)).status).toBe(404);
    expect((await api.get('/api/ducks/abc')).status).toBe(400);
  });
});

describe('PATCH /api/ducks/:id', () => {
  it('updates price and quantity', async () => {
    const duck = await add();
    const res = await api.patch(`/api/ducks/${duck.id}`).send({ price: 30, quantity: 0 });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...duck, price: 30, quantity: 0 });
  });

  it('accepts values that change nothing', async () => {
    const duck = await add();
    const res = await api.patch(`/api/ducks/${duck.id}`).send({ price: duck.price });
    expect(res.status).toBe(200);
  });

  it.each([{ color: 'Green' }, { size: 'Small' }, {}])('rejects %j', async (changes) => {
    const duck = await add();
    expect((await api.patch(`/api/ducks/${duck.id}`).send(changes)).status).toBe(400);
  });

  it('refuses a price that duplicates another duck', async () => {
    await add({ price: 20 });
    const other = await add({ price: 22 });
    const res = await api.patch(`/api/ducks/${other.id}`).send({ price: 20 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUCK_ALREADY_EXISTS');
  });

  it('does not update a deleted duck', async () => {
    const duck = await add();
    await api.delete(`/api/ducks/${duck.id}`);
    expect((await api.patch(`/api/ducks/${duck.id}`).send({ quantity: 1 })).status).toBe(404);
  });
});

describe('DELETE /api/ducks/:id', () => {
  it('hides the duck but keeps the record', async () => {
    const duck = await add();
    expect((await api.delete(`/api/ducks/${duck.id}`)).status).toBe(204);
    expect((await api.get(`/api/ducks/${duck.id}`)).status).toBe(404);

    const [row] = await db.select().from(ducks).where(eq(ducks.id, duck.id));
    expect(row).toMatchObject({ deleted: true, quantity: 100 });
  });

  it('returns 404 when already deleted', async () => {
    const duck = await add();
    await api.delete(`/api/ducks/${duck.id}`);
    expect((await api.delete(`/api/ducks/${duck.id}`)).status).toBe(404);
  });
});
