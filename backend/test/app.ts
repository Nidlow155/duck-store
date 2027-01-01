import { createApp } from '../src/app.js';
import type { Database } from '../src/db/client.js';
import { TokenService } from '../src/modules/auth/token.js';
import type { Role } from '../src/shared/enums.js';

const jwtSecret = 'test-secret';

export const createTestApp = (db: Database) => createApp(db, { jwtSecret, secureCookies: false });

export const tokenFor = (role: Role) =>
  new TokenService(jwtSecret).sign({ id: 1, username: role, role });
