import { createDatabase } from '../src/db/client.js';
import { ducks, orders, users } from '../src/db/schema.js';

// Deliberately separate from DATABASE_URL: the tests delete all rows.
const url = process.env.TEST_DATABASE_URL ?? 'mysql://duck:duck@127.0.0.1:3307/duckstore_test';

export const createTestDatabase = () => createDatabase(url);

export async function clear(db: ReturnType<typeof createTestDatabase>['db']) {
  await db.delete(orders);
  await db.delete(ducks);
  await db.delete(users);
}
