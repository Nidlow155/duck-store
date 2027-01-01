import { runMigrations } from '../src/db/migrations.js';
import { createTestDatabase } from './database.js';

export default async function setup() {
  const { db, close } = createTestDatabase();
  try {
    await runMigrations(db);
  } finally {
    await close();
  }
}
