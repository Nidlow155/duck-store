import { config } from '../config.js';
import { hashPassword } from '../modules/auth/password.js';
import { createDatabase } from './client.js';
import { ducks, users } from './schema.js';

// The inventory shown in the specification's mockup.
const mockupDucks: (typeof ducks.$inferInsert)[] = [
  { id: 1, color: 'Red', size: 'Large', price: 20, quantity: 1800 },
  { id: 2, color: 'Green', size: 'Large', price: 20, quantity: 2000 },
  { id: 3, color: 'Yellow', size: 'Medium', price: 15, quantity: 800 },
  { id: 4, color: 'Black', size: 'Medium', price: 15, quantity: 950 },
  { id: 5, color: 'Green', size: 'Small', price: 10, quantity: 600 },
  { id: 6, color: 'Yellow', size: 'XLarge', price: 25, quantity: 5000 },
  { id: 7, color: 'Red', size: 'XSmall', price: 8, quantity: 300 },
];

// These passwords are public, so never seed a real deployment.
const demoUsers = [
  { username: 'admin', password: 'admin-demo', role: 'admin' },
  { username: 'staff', password: 'staff-demo', role: 'staff' },
] as const;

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
