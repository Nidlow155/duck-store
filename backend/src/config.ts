import { randomBytes } from 'node:crypto';

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('Set JWT_SECRET to run in production');
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'mysql://duck:duck@127.0.0.1:3307/duckstore',
  /** The built frontend to serve. In development, Vite serves it instead. */
  webDir: process.env.WEB_DIR,
  // A random development secret keeps a usable one out of the repository.
  // The cost is that restarting the API logs everyone out.
  jwtSecret: process.env.JWT_SECRET ?? randomBytes(32).toString('hex'),
  // Secure cookies need HTTPS, which local development does not have.
  secureCookies: isProduction,
};
