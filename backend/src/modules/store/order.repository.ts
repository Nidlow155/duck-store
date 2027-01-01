import type { Executor } from '../../db/client.js';
import { orders, type NewOrder } from '../../db/schema.js';

export class OrderRepository {
  constructor(private readonly db: Executor) {}

  async create(order: NewOrder): Promise<number> {
    const [result] = await this.db.insert(orders).values(order);
    return result.insertId;
  }
}
