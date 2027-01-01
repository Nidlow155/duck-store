import express from 'express';
import type { Database } from './db/client.js';
import { docsRoutes } from './docs/docs.routes.js';
import { authenticate } from './modules/auth/auth.middleware.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { TokenService } from './modules/auth/token.js';
import { UserRepository } from './modules/auth/user.repository.js';
import { orderRoutes } from './modules/store/order.routes.js';
import { OrderService } from './modules/store/order.service.js';
import { DuckRepository } from './modules/warehouse/duck.repository.js';
import { duckRoutes } from './modules/warehouse/duck.routes.js';
import { DuckService } from './modules/warehouse/duck.service.js';
import { errorHandler, routeNotFound } from './shared/error-handler.js';

interface AppOptions {
  jwtSecret: string;
  secureCookies: boolean;
  /** Folder of the built frontend. Leave out to serve only the API. */
  webDir?: string;
}

export function createApp(db: Database, { jwtSecret, secureCookies, webDir }: AppOptions) {
  const tokens = new TokenService(jwtSecret);
  const authService = new AuthService(new UserRepository(db), tokens);

  const app = express();
  app.use(express.json({ limit: '10kb' }));
  app.use(authenticate(tokens));

  app.use('/api/auth', authRoutes(authService, secureCookies));
  app.use('/api/ducks', duckRoutes(new DuckService(new DuckRepository(db))));
  app.use('/api/orders', orderRoutes(new OrderService(db)));

  app.use('/api/docs', docsRoutes());

  if (webDir) {
    app.use('/api', routeNotFound);
    app.use(express.static(webDir));
    // The browser handles page addresses such as /store.
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: webDir }));
  }

  app.use(routeNotFound);
  app.use(errorHandler);
  return app;
}
