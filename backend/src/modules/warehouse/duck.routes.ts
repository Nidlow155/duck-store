import { Router } from 'express';
import { idSchema, parse } from '../../shared/validation.js';
import { createDuckSchema, updateDuckSchema } from './duck.schemas.js';
import type { DuckService } from './duck.service.js';

export function duckRoutes(service: DuckService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await service.list());
  });

  router.get('/:id', async (req, res) => {
    res.json(await service.get(parse(idSchema, req.params.id)));
  });

  router.post('/', async (req, res) => {
    const { duck, created } = await service.add(parse(createDuckSchema, req.body));
    res.status(created ? 201 : 200).json(duck);
  });

  router.patch('/:id', async (req, res) => {
    const id = parse(idSchema, req.params.id);
    res.json(await service.update(id, parse(updateDuckSchema, req.body)));
  });

  router.delete('/:id', async (req, res) => {
    await service.delete(parse(idSchema, req.params.id));
    res.status(204).end();
  });

  return router;
}
