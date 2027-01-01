import type { Database } from '../../db/client.js';
import type { Order } from '../../db/schema.js';
import { conflict, notFound } from '../../shared/errors.js';
import { DuckRepository } from '../warehouse/duck.repository.js';
import { CountryRateRepository } from './country-rate.repository.js';
import { OrderRepository } from './order.repository.js';
import type { CreateOrder } from './order.schemas.js';
import { createPackage } from './packaging/package-factory.js';
import { calculatePrice } from './pricing/calculate-price.js';

interface PlacedOrder {
  order: Order;
  /** False when the order already existed and this request was a retry. */
  created: boolean;
}

export class OrderService {
  constructor(private readonly db: Database) {}

  /** Places an order. Repeating a request with the same key returns the original order. */
  async place(input: CreateOrder, idempotencyKey?: string): Promise<PlacedOrder> {
    if (idempotencyKey === undefined) return { order: await this.create(input), created: true };

    const existing = await this.findRetried(input, idempotencyKey);
    if (existing) return { order: existing, created: false };

    try {
      return { order: await this.create(input, idempotencyKey), created: true };
    } catch (error) {
      // A simultaneous request with the same key may have finished first. That makes this one
      // fail, on the unique key or because the stock is now gone, even though the order exists.
      const winner = await this.findRetried(input, idempotencyKey);
      if (winner) return { order: winner, created: false };
      throw error;
    }
  }

  private async findRetried(input: CreateOrder, key: string): Promise<Order | undefined> {
    const order = await new OrderRepository(this.db).findByIdempotencyKey(key);
    const fields = Object.keys(input) as (keyof CreateOrder)[];
    if (order && fields.some((field) => order[field] !== input[field])) {
      throw conflict('IDEMPOTENCY_KEY_REUSED', 'This key was already used for a different order');
    }
    return order;
  }

  /** Checks stock, prices the order, reduces stock and saves the order, or does none of it. */
  private async create(input: CreateOrder, idempotencyKey?: string): Promise<Order> {
    const { color, size, quantity, country, shippingMode } = input;
    const countryRate = await new CountryRateRepository(this.db).findRate(country);

    return this.db.transaction(
      async (tx) => {
        const ducks = new DuckRepository(tx);
        const duck = await ducks.lockCheapestWithStock(color, size, quantity);
        if (!duck) {
          throw (await ducks.existsActive(color, size))
            ? conflict('INSUFFICIENT_STOCK', `Not enough ${color} ${size} ducks in stock`)
            : notFound(`There are no ${color} ${size} ducks`);
        }

        const { type: packageType, protections } = createPackage(size, shippingMode);
        const price = calculatePrice({
          unitPrice: duck.price,
          quantity,
          packageType,
          country,
          countryRate,
          shippingMode,
        });
        const order = {
          ...input,
          duckId: duck.id,
          unitPrice: duck.price,
          packageType,
          protections,
          ...price,
        };

        await ducks.reduceStock(duck.id, quantity);
        const id = await new OrderRepository(tx).create({ ...order, idempotencyKey });
        return { id, ...order };
      },
      // Locks only the matching rows, rather than every row the query scans.
      { isolationLevel: 'read committed' },
    );
  }
}
