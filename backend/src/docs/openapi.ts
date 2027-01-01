import { z } from 'zod';
import { loginSchema } from '../modules/auth/auth.schemas.js';
import { createOrderSchema, type CreateOrder } from '../modules/store/order.schemas.js';
import { createDuckSchema, updateDuckSchema } from '../modules/warehouse/duck.schemas.js';
import { COLORS, PACKAGE_TYPES, PROTECTIONS, ROLES, SHIPPING_MODES, SIZES } from '../shared/enums.js';

/** Requests are documented from the schemas that validate them, so the two cannot disagree. */
function toJsonSchema(schema: z.ZodType) {
  const { $schema: _, ...jsonSchema } = z.toJSONSchema(schema, { io: 'input' });
  return jsonSchema;
}

const duck = z.object({
  id: z.int(),
  color: z.enum(COLORS),
  size: z.enum(SIZES),
  price: z.number(),
  quantity: z.int(),
  deleted: z.boolean(),
});

const order = z.object({
  id: z.int(),
  color: z.enum(COLORS),
  size: z.enum(SIZES),
  quantity: z.int(),
  country: z.string(),
  shippingMode: z.enum(SHIPPING_MODES),
  duckId: z.int(),
  unitPrice: z.number(),
  packageType: z.enum(PACKAGE_TYPES),
  protections: z.array(z.enum(PROTECTIONS)),
  subtotal: z.number(),
  adjustments: z.array(
    z.object({
      type: z.enum(['discount', 'charge']),
      description: z.string(),
      rate: z.number().optional(),
      amount: z.number(),
    }),
  ),
  total: z.number(),
});

const user = z.object({ id: z.int(), username: z.string(), role: z.enum(ROLES) });

const error = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
});

/** Each of these can be filled by the seeded ducks. */
export const orderExamples: Record<string, { summary: string; value: CreateOrder }> = {
  land: {
    summary: 'Wood by land to the USA, with the bulk discount',
    value: { color: 'Red', size: 'Large', quantity: 200, country: 'USA', shippingMode: 'Land' },
  },
  sea: {
    summary: 'Cardboard by sea to Bolivia, with two kinds of protection',
    value: { color: 'Black', size: 'Medium', quantity: 50, country: 'Bolivia', shippingMode: 'Sea' },
  },
  air: {
    summary: 'Over 1,000 units by air to India, with the air discount',
    value: { color: 'Yellow', size: 'XLarge', quantity: 1001, country: 'India', shippingMode: 'Air' },
  },
  plastic: {
    summary: 'Plastic by air to a country with the default rate',
    value: { color: 'Green', size: 'Small', quantity: 10, country: 'France', shippingMode: 'Air' },
  },
};

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object, extra = {}) => ({ 'application/json': { schema, ...extra } });
const ok = (description: string, schema: object) => ({ description, content: json(schema) });
const failed = (description: string) => ok(description, ref('Error'));
const body = (name: string, extra = {}) => ({ required: true, content: json(ref(name), extra) });

const invalid = { 400: failed('The request is invalid') };
const staffOnly = { 401: failed('Not logged in'), 403: failed('The role does not allow this') };
const missing = { 404: failed('No such duck') };
const security = [{ cookie: [] }, { bearer: [] }];

const duckId = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
  example: 1,
};

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Duck Store API',
    version: '1.0.0',
    description:
      'Anyone can view ducks and place orders. To change ducks, run **Log in** first: the browser then sends your session with every request.',
  },
  servers: [{ url: '/api' }],
  tags: [{ name: 'Store' }, { name: 'Warehouse' }, { name: 'Login' }],
  paths: {
    '/orders': {
      post: {
        tags: ['Store'],
        summary: 'Place an order',
        description:
          'Returns the packaging, the total and every discount and charge. Uses the cheapest matching duck with enough stock, and reduces its quantity.',
        parameters: [
          {
            name: 'Idempotency-Key',
            in: 'header',
            description:
              'Optional: leave empty for a normal order. Repeating a value returns the original order.',
            schema: { type: 'string', maxLength: 100 },
          },
        ],
        requestBody: body('NewOrder', { examples: orderExamples }),
        responses: {
          201: ok('The order was placed', ref('Order')),
          200: ok('A retry: this is the original order', ref('Order')),
          ...invalid,
          ...missing,
          409: failed('Not enough stock, or the key was used for a different order'),
        },
      },
    },
    '/ducks': {
      get: {
        tags: ['Warehouse'],
        summary: 'List ducks, highest quantity first',
        responses: { 200: ok('The ducks', { type: 'array', items: ref('Duck') }) },
      },
      post: {
        tags: ['Warehouse'],
        summary: 'Add a duck, or add to the quantity of a matching one',
        security,
        requestBody: body('NewDuck', {
          example: { color: 'Red', size: 'Large', price: 20, quantity: 50 },
        }),
        responses: {
          201: ok('A new duck was created', ref('Duck')),
          200: ok('The quantity was added to an existing duck', ref('Duck')),
          ...invalid,
          ...staffOnly,
        },
      },
    },
    '/ducks/{id}': {
      parameters: [duckId],
      get: {
        tags: ['Warehouse'],
        summary: 'Get one duck',
        responses: { 200: ok('The duck', ref('Duck')), ...invalid, ...missing },
      },
      patch: {
        tags: ['Warehouse'],
        summary: 'Change the price, the quantity or both',
        security,
        requestBody: body('DuckChanges', { example: { quantity: 1900 } }),
        responses: {
          200: ok('The updated duck', ref('Duck')),
          ...invalid,
          ...staffOnly,
          ...missing,
          409: failed('Another duck already has this color, size and price'),
        },
      },
      delete: {
        tags: ['Warehouse'],
        summary: 'Delete a duck (admins only)',
        security,
        responses: {
          204: { description: 'The duck was marked as deleted' },
          ...invalid,
          ...staffOnly,
          ...missing,
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Login'],
        summary: 'Log in',
        requestBody: body('Credentials', {
          examples: {
            admin: { value: { username: 'admin', password: 'admin-demo' } },
            staff: { value: { username: 'staff', password: 'staff-demo' } },
          },
        }),
        responses: {
          200: ok('Logged in', {
            type: 'object',
            required: ['user', 'token'],
            properties: { user: ref('User'), token: { type: 'string' } },
          }),
          ...invalid,
          401: failed('The username or password is incorrect'),
          429: failed('Too many failed logins'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Login'],
        summary: 'Log out',
        responses: { 204: { description: 'The session cookie was cleared' } },
      },
    },
    '/auth/session': {
      get: {
        tags: ['Login'],
        summary: 'Get the logged-in user',
        responses: {
          200: ok('The user, or null when logged out', {
            type: 'object',
            required: ['user'],
            properties: { user: { anyOf: [ref('User'), { type: 'null' }] } },
          }),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      cookie: { type: 'apiKey', in: 'cookie', name: 'session' },
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      NewOrder: toJsonSchema(createOrderSchema),
      Order: toJsonSchema(order),
      NewDuck: toJsonSchema(createDuckSchema),
      DuckChanges: toJsonSchema(updateDuckSchema),
      Duck: toJsonSchema(duck),
      Credentials: toJsonSchema(loginSchema),
      User: toJsonSchema(user),
      Error: toJsonSchema(error),
    },
  },
};
