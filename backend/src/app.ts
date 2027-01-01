import express from 'express';
import type { Database } from './db/client.js';
import { orderRoutes } from './modules/store/order.routes.js';
import { OrderService } from './modules/store/order.service.js';
import { DuckRepository } from './modules/warehouse/duck.repository.js';
import { duckRoutes } from './modules/warehouse/duck.routes.js';
import { DuckService } from './modules/warehouse/duck.service.js';
import { errorHandler, routeNotFound } from './shared/error-handler.js';

export function createApp(db: Database) {
  const app = express();
  app.use(express.json());

  app.use('/api/ducks', duckRoutes(new DuckService(new DuckRepository(db))));
  app.use('/api/orders', orderRoutes(new OrderService(db)));

  app.use(routeNotFound);
  app.use(errorHandler);
  return app;
}
