import { eq } from 'drizzle-orm';
import type { Executor } from '../../db/client.js';
import { orders, type NewOrder, type Order } from '../../db/schema.js';

export class OrderRepository {
  constructor(private readonly db: Executor) {}

  async create(order: NewOrder): Promise<number> {
    const [result] = await this.db.insert(orders).values(order);
    return result.insertId;
  }

  async findByIdempotencyKey(key: string): Promise<Order | undefined> {
    const [match] = await this.db.select().from(orders).where(eq(orders.idempotencyKey, key));
    if (!match) return undefined;
    const { idempotencyKey: _key, createdAt: _createdAt, ...order } = match;
    return order;
  }
}
