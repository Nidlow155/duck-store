import type { ducks } from './schema.js';

// The inventory shown in the specification's mockup.
export const mockupDucks: (typeof ducks.$inferInsert)[] = [
  { id: 1, color: 'Red', size: 'Large', price: 20, quantity: 1800 },
  { id: 2, color: 'Green', size: 'Large', price: 20, quantity: 2000 },
  { id: 3, color: 'Yellow', size: 'Medium', price: 15, quantity: 800 },
  { id: 4, color: 'Black', size: 'Medium', price: 15, quantity: 950 },
  { id: 5, color: 'Green', size: 'Small', price: 10, quantity: 600 },
  { id: 6, color: 'Yellow', size: 'XLarge', price: 25, quantity: 5000 },
  { id: 7, color: 'Red', size: 'XSmall', price: 8, quantity: 300 },
];

// These passwords are public, so never seed a real deployment.
export const demoUsers = [
  { username: 'admin', password: 'admin-demo', role: 'admin' },
  { username: 'staff', password: 'staff-demo', role: 'staff' },
] as const;
