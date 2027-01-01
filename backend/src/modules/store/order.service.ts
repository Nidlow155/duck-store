import type { Database } from '../../db/client.js';
import type { NewOrder } from '../../db/schema.js';
import { conflict, notFound } from '../../shared/errors.js';
import { DuckRepository } from '../warehouse/duck.repository.js';
import { CountryRateRepository } from './country-rate.repository.js';
import { OrderRepository } from './order.repository.js';
import type { CreateOrder } from './order.schemas.js';
import { createPackage } from './packaging/package-factory.js';
import { calculatePrice } from './pricing/calculate-price.js';

export class OrderService {
  constructor(private readonly db: Database) {}

  /** Checks stock, prices the order, reduces stock and saves the order, or does none of it. */
  async place(input: CreateOrder): Promise<NewOrder & { id: number }> {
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
        const id = await new OrderRepository(tx).create(order);
        return { id, ...order };
      },
      // Locks only the matching rows, rather than every row the query scans.
      { isolationLevel: 'read committed' },
    );
  }
}
