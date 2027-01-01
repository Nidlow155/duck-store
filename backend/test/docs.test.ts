import SwaggerParser from '@apidevtools/swagger-parser';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { z } from 'zod';
import { mockupDucks } from '../src/db/seed-data.js';
import { ducks } from '../src/db/schema.js';
import { openApiDocument, orderExamples } from '../src/docs/openapi.js';
import { createTestApp, tokenFor } from './app.js';
import { clear, createTestDatabase } from './database.js';

const { db, close } = createTestDatabase();
const api = request.agent(createTestApp(db)).auth(await tokenFor('admin'), { type: 'bearer' });

beforeAll(async () => {
  await clear(db);
  await db.insert(ducks).values(mockupDucks);
});
afterAll(close);

const { schemas } = openApiDocument.components;
const conformsTo = (name: keyof typeof schemas, value: unknown) =>
  z.fromJSONSchema(schemas[name] as Parameters<typeof z.fromJSONSchema>[0]).safeParse(value).error;

it('is a valid OpenAPI document', async () => {
  const copy = structuredClone(openApiDocument) as unknown as Parameters<
    typeof SwaggerParser.validate
  >[0];
  await expect(SwaggerParser.validate(copy)).resolves.toBeDefined();
});

it('is served with its interactive page', async () => {
  expect((await api.get('/api/docs/openapi.json')).body.info.title).toBe('Duck Store API');
  expect((await api.get('/api/docs/')).text).toContain('swagger-ui');
});

it.each(Object.entries(orderExamples))(
  'has a working "%s" order example that matches the documented response',
  async (_name, { value }) => {
    const res = await api.post('/api/orders').send(value);
    expect(res.status).toBe(201);
    expect(conformsTo('Order', res.body)).toBeUndefined();
  },
);

it('documents ducks and errors as the API returns them', async () => {
  expect(conformsTo('Duck', (await api.get('/api/ducks/1')).body)).toBeUndefined();
  expect(conformsTo('Error', (await api.post('/api/ducks').send({})).body)).toBeUndefined();
});

it('documents only routes that exist', async () => {
  for (const [path, operations] of Object.entries(openApiDocument.paths)) {
    for (const method of ['get', 'post', 'patch', 'delete'] as const) {
      if (!(method in operations)) continue;
      const res = await api[method](`/api${path.replace('{id}', '999999')}`).send({});
      expect(res.body.error?.message ?? '', `${method} ${path}`).not.toContain('No route');
    }
  }
});
