import { Router } from 'express';
import { parse } from '../../shared/validation.js';
import { createOrderSchema, idempotencyKeySchema } from './order.schemas.js';
import type { OrderService } from './order.service.js';

export function orderRoutes(service: OrderService): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const input = parse(createOrderSchema, req.body);
    const key = parse(idempotencyKeySchema, req.get('Idempotency-Key'));
    const { order, created } = await service.place(input, key);
    res.status(created ? 201 : 200).json(order);
  });

  return router;
}
