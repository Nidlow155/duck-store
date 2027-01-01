import type { Duck } from '../../db/schema.js';
import { conflict, hasMysqlCode, notFound } from '../../shared/errors.js';
import { MAX_QUANTITY } from '../../shared/limits.js';
import type { DuckRepository } from './duck.repository.js';
import type { CreateDuck, UpdateDuck } from './duck.schemas.js';

export class DuckService {
  constructor(private readonly ducks: DuckRepository) {}

  list(): Promise<Duck[]> {
    return this.ducks.findAllActive();
  }

  async get(id: number): Promise<Duck> {
    const duck = await this.ducks.findActiveById(id);
    if (!duck) throw duckNotFound(id);
    return duck;
  }

  async add(input: CreateDuck): Promise<{ duck: Duck; created: boolean }> {
    try {
      const { id, created } = await this.ducks.addStock(input);
      return { duck: await this.get(id), created };
    } catch (error) {
      if (hasMysqlCode(error, 'ER_CHECK_CONSTRAINT_VIOLATED')) {
        throw conflict('QUANTITY_TOO_LARGE', `A duck can have a quantity of at most ${MAX_QUANTITY.toLocaleString('en-US')}`);
      }
      throw error;
    }
  }

  async update(id: number, changes: UpdateDuck): Promise<Duck> {
    try {
      if (!(await this.ducks.update(id, changes))) throw duckNotFound(id);
    } catch (error) {
      if (hasMysqlCode(error, 'ER_DUP_ENTRY')) {
        throw conflict(
          'DUCK_ALREADY_EXISTS',
          'Another duck already has this color, size and price',
        );
      }
      throw error;
    }
    return this.get(id);
  }

  async delete(id: number): Promise<void> {
    if (!(await this.ducks.softDelete(id))) throw duckNotFound(id);
  }
}

const duckNotFound = (id: number) => notFound(`Duck ${id} was not found`);
