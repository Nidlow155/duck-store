import { Router } from 'express';
import { parse } from '../../shared/validation.js';
import { createOrderSchema } from './order.schemas.js';
import type { OrderService } from './order.service.js';

export function orderRoutes(service: OrderService): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    res.status(201).json(await service.place(parse(createOrderSchema, req.body)));
  });

  return router;
}
