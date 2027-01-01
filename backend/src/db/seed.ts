import { config } from '../config.js';
import { hashPassword } from '../modules/auth/password.js';
import { createDatabase } from './client.js';
import { ducks, users } from './schema.js';
import { demoUsers, mockupDucks } from './seed-data.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The seed adds accounts with public passwords, so it cannot run in production');
}

const { db, close } = createDatabase(config.databaseUrl);
try {
  if ((await db.$count(ducks)) > 0) {
    console.log('Ducks already exist, so none were seeded');
  } else {
    await db.insert(ducks).values(mockupDucks);
    console.log(`Seeded ${mockupDucks.length} ducks`);
  }

  if ((await db.$count(users)) > 0) {
    console.log('Users already exist, so none were seeded');
  } else {
    for (const { username, password, role } of demoUsers) {
      await db.insert(users).values({ username, passwordHash: await hashPassword(password), role });
    }
    console.log(`Seeded ${demoUsers.length} demo users`);
  }
} finally {
  await close();
}
