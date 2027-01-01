import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { ducks, orders } from '../src/db/schema.js';
import { createTestApp } from './app.js';
import { clear, createTestDatabase } from './database.js';

const { db, close } = createTestDatabase();
const api = request(createTestApp(db));

const order = (overrides = {}) =>
  api.post('/api/orders').send({
    color: 'Red',
    size: 'Large',
    quantity: 200,
    country: 'USA',
    shippingMode: 'Land',
    ...overrides,
  });

const addDuck = async (price: number, quantity: number, deleted = false) => {
  const [{ insertId }] = await db
    .insert(ducks)
    .values({ color: 'Red', size: 'Large', price, quantity, deleted });
  return insertId;
};

const stock = async () =>
  Object.fromEntries((await db.select().from(ducks)).map((duck) => [duck.id, duck.quantity]));

beforeEach(() => clear(db));
afterAll(close);

it('prices the order, reduces stock and saves the order', async () => {
  const id = await addDuck(20, 500);

  const res = await order();
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({
    duckId: id,
    packageType: 'wood',
    protections: ['polystyrene_balls'],
    unitPrice: 20,
    subtotal: 4000,
    total: 5964.8,
  });
  expect(res.body.adjustments).toHaveLength(4);

  expect(await stock()).toEqual({ [id]: 300 });
  const [saved] = await db.select().from(orders);
  expect(saved).toMatchObject(res.body);
});

it.each([
  ['USA', 0.18],
  ['us', 0.18],
  ['United States', 0.18],
  ['Bolivia', 0.13],
  ['BO', 0.13],
  ['india', 0.19],
  ['IN', 0.19],
  ['France', 0.15],
])('charges %s a rate of %d', async (country, rate) => {
  await addDuck(20, 500);
  const { body } = await order({ country });
  expect(body.adjustments).toContainEqual(
    expect.objectContaining({ description: `Destination: ${country}`, rate }),
  );
});

it('uses the cheapest duck that can fill the whole order', async () => {
  const deleted = await addDuck(10, 500, true);
  const tooFew = await addDuck(18, 199);
  const expensive = await addDuck(22, 500);
  const cheapest = await addDuck(20, 200);

  expect((await order()).body).toMatchObject({ duckId: cheapest, unitPrice: 20 });
  expect(await stock()).toEqual({ [deleted]: 500, [tooFew]: 199, [expensive]: 500, [cheapest]: 0 });
});

it('rejects an order no single duck can fill, and changes nothing', async () => {
  const first = await addDuck(20, 150);
  const second = await addDuck(22, 150);

  const res = await order();
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
  expect(await stock()).toEqual({ [first]: 150, [second]: 150 });
  expect(await db.$count(orders)).toBe(0);
});

it('returns 404 when the duck does not exist or is deleted', async () => {
  await addDuck(20, 500, true);
  expect((await order()).status).toBe(404);
});

it('never oversells when orders arrive together', async () => {
  const id = await addDuck(20, 500);

  const statuses = (await Promise.all(Array.from({ length: 6 }, () => order()))).map(
    (res) => res.status,
  );
  expect(statuses.sort()).toEqual([201, 201, 409, 409, 409, 409]);
  expect(await stock()).toEqual({ [id]: 100 });
  expect(await db.$count(orders)).toBe(2);
});

it.each([
  ['shippingMode', { shippingMode: 'Rail' }],
  ['country', { country: '  ' }],
  ['quantity', { quantity: 0 }],
])('rejects an invalid %s', async (field, overrides) => {
  const res = await order(overrides);
  expect(res.status).toBe(400);
  expect(res.body.error.details).toMatchObject([{ field }]);
});

describe('with an Idempotency-Key', () => {
  const orderWithKey = (key: string, overrides = {}) => order(overrides).set('Idempotency-Key', key);

  it('returns the original order when a request is repeated', async () => {
    const id = await addDuck(20, 500);

    const first = await orderWithKey('key-1');
    const retry = await orderWithKey('key-1');
    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    expect(retry.body).toEqual(first.body);

    expect(await stock()).toEqual({ [id]: 300 });
    expect((await orderWithKey('key-2')).status).toBe(201);
  });

  // With 200 in stock, the first request sells everything, so the others see no stock left.
  it.each([500, 200])('creates one order from simultaneous requests with %d in stock', async (quantity) => {
    const id = await addDuck(20, quantity);

    const responses = await Promise.all(Array.from({ length: 6 }, () => orderWithKey('key-1')));
    expect(responses.map((res) => res.status).sort()).toEqual([200, 200, 200, 200, 200, 201]);
    expect(new Set(responses.map((res) => res.body.id)).size).toBe(1);

    expect(await stock()).toEqual({ [id]: quantity - 200 });
    expect(await db.$count(orders)).toBe(1);
  });

  it('refuses to reuse a key for a different order', async () => {
    await addDuck(20, 500);
    await orderWithKey('key-1');
    const res = await orderWithKey('key-1', { quantity: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('does not use up the key when the order fails', async () => {
    expect((await orderWithKey('key-1')).status).toBe(404);
    await addDuck(20, 500);
    expect((await orderWithKey('key-1')).status).toBe(201);
  });
});
