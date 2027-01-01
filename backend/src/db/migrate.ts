import { config } from '../config.js';
import { createDatabase } from './client.js';
import { runMigrations } from './migrations.js';

const { db, close } = createDatabase(config.databaseUrl);
try {
  await runMigrations(db);
  console.log('Migrations applied');
} finally {
  await close();
}
