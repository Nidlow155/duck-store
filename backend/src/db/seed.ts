import { config } from '../config.js';
import { createDatabase } from './client.js';
import { ducks } from './schema.js';
import { mockupDucks } from './seed-data.js';

const { db, close } = createDatabase(config.databaseUrl);
try {
  if ((await db.$count(ducks)) > 0) {
    console.log('Ducks already exist, so none were seeded');
  } else {
    await db.insert(ducks).values(mockupDucks);
    console.log(`Seeded ${mockupDucks.length} ducks`);
  }
} finally {
  await close();
}
