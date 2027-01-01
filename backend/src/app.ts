import express from 'express';
import type { Database } from './db/client.js';
import { docsRoutes } from './docs/docs.routes.js';
import { orderRoutes } from './modules/store/order.routes.js';
import { OrderService } from './modules/store/order.service.js';
import { DuckRepository } from './modules/warehouse/duck.repository.js';
import { duckRoutes } from './modules/warehouse/duck.routes.js';
import { DuckService } from './modules/warehouse/duck.service.js';
import { errorHandler, routeNotFound } from './shared/error-handler.js';

interface AppOptions {
  /** Folder of the built frontend. Leave out to serve only the API. */
  webDir?: string;
}

export function createApp(db: Database, { webDir }: AppOptions = {}) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));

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
