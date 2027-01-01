import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  char,
  decimal,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  timestamp,
  tinyint,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { COLORS, PACKAGE_TYPES, ROLES, SHIPPING_MODES, SIZES, type Protection } from '../shared/enums.js';
import { MAX_QUANTITY } from '../shared/limits.js';
import type { Adjustment } from '../modules/store/pricing/pricing-rule.js';

export const ducks = mysqlTable(
  'ducks',
  {
    id: int().autoincrement().primaryKey(),
    color: mysqlEnum(COLORS).notNull(),
    size: mysqlEnum(SIZES).notNull(),
    price: decimal({ precision: 10, scale: 2, mode: 'number' }).notNull(),
    quantity: int().notNull(),
    deleted: boolean().notNull().default(false),
    // NULLs never collide in a unique index, so deleted ducks do not block new ones.
    activeKey: tinyint('active_key').generatedAlwaysAs(sql`(if(deleted, null, 1))`, {
      mode: 'stored',
    }),
  },
  (table) => [
    uniqueIndex('ducks_active_unique').on(table.color, table.size, table.price, table.activeKey),
    // Validation limits each request. This also limits what repeated adds can build up to.
    check('ducks_quantity_range', sql`${table.quantity} between 0 and ${sql.raw(String(MAX_QUANTITY))}`),
  ],
);

/** Duck details are copied so that later edits do not change past orders. */
export const orders = mysqlTable(
  'orders',
  {
    id: int().autoincrement().primaryKey(),
    duckId: int('duck_id')
      .notNull()
      .references(() => ducks.id),
    color: mysqlEnum(COLORS).notNull(),
    size: mysqlEnum(SIZES).notNull(),
    unitPrice: decimal('unit_price', { precision: 10, scale: 2, mode: 'number' }).notNull(),
    quantity: int().notNull(),
    country: varchar({ length: 100 }).notNull(),
    shippingMode: mysqlEnum('shipping_mode', SHIPPING_MODES).notNull(),
    packageType: mysqlEnum('package_type', PACKAGE_TYPES).notNull(),
    protections: json().$type<Protection[]>().notNull(),
    subtotal: decimal({ precision: 15, scale: 2, mode: 'number' }).notNull(),
    adjustments: json().$type<Adjustment[]>().notNull(),
    total: decimal({ precision: 15, scale: 2, mode: 'number' }).notNull(),
    /** Chosen by the client, so that retrying a request cannot order twice. */
    idempotencyKey: varchar('idempotency_key', { length: 100 }).unique(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('orders_duck_id_idx').on(table.duckId)],
);

/** Countries with their own charge. Any other country pays the default rate. */
export const countryRates = mysqlTable('country_rates', {
  countryCode: char('country_code', { length: 2 }).primaryKey(),
  name: varchar({ length: 100 }).notNull().unique(),
  rate: decimal({ precision: 5, scale: 4, mode: 'number' }).notNull(),
});

export const users = mysqlTable('users', {
  id: int().autoincrement().primaryKey(),
  username: varchar({ length: 50 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: mysqlEnum(ROLES).notNull(),
});

export type User = typeof users.$inferSelect;
export type Duck = Omit<typeof ducks.$inferSelect, 'activeKey'>;
/** An order as the API returns it. */
export type Order = Omit<typeof orders.$inferSelect, 'idempotencyKey' | 'createdAt'>;
export type NewOrder = typeof orders.$inferInsert;
