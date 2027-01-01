import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import type { Executor } from '../../db/client.js';
import { ducks, type Duck } from '../../db/schema.js';
import type { Color, Size } from '../../shared/enums.js';
import type { CreateDuck, UpdateDuck } from './duck.schemas.js';

const duckColumns = {
  id: ducks.id,
  color: ducks.color,
  size: ducks.size,
  price: ducks.price,
  quantity: ducks.quantity,
  deleted: ducks.deleted,
};

const isActive = eq(ducks.deleted, false);

export class DuckRepository {
  constructor(private readonly db: Executor) {}

  findAllActive(): Promise<Duck[]> {
    return this.db
      .select(duckColumns)
      .from(ducks)
      .where(isActive)
      .orderBy(desc(ducks.quantity), asc(ducks.id));
  }

  async findActiveById(id: number): Promise<Duck | undefined> {
    const [duck] = await this.db
      .select(duckColumns)
      .from(ducks)
      .where(and(eq(ducks.id, id), isActive));
    return duck;
  }

  /** Inserts the duck, or adds its quantity to the active duck with the same color, size and price. */
  async addStock(input: CreateDuck): Promise<{ id: number; created: boolean }> {
    const [result] = await this.db
      .insert(ducks)
      .values(input)
      .onDuplicateKeyUpdate({
        set: {
          // Makes MySQL report the existing row's id as insertId.
          id: sql`last_insert_id(${ducks.id})`,
          quantity: sql`${ducks.quantity} + ${input.quantity}`,
        },
      });
    // MySQL reports 1 affected row for an insert and 2 for an update.
    return { id: result.insertId, created: result.affectedRows === 1 };
  }

  async update(id: number, changes: UpdateDuck): Promise<boolean> {
    const [result] = await this.db
      .update(ducks)
      .set(changes)
      .where(and(eq(ducks.id, id), isActive));
    return result.affectedRows > 0;
  }

  async softDelete(id: number): Promise<boolean> {
    const [result] = await this.db
      .update(ducks)
      .set({ deleted: true })
      .where(and(eq(ducks.id, id), isActive));
    return result.affectedRows > 0;
  }

  async existsActive(color: Color, size: Size): Promise<boolean> {
    const matches = await this.db
      .select({ id: ducks.id })
      .from(ducks)
      .where(and(eq(ducks.color, color), eq(ducks.size, size), isActive))
      .limit(1);
    return matches.length > 0;
  }

  /** Locks the row until the transaction ends, so two orders cannot sell the same stock. */
  async lockCheapestWithStock(color: Color, size: Size, quantity: number): Promise<Duck | undefined> {
    const [duck] = await this.db
      .select(duckColumns)
      .from(ducks)
      .where(
        and(
          eq(ducks.color, color),
          eq(ducks.size, size),
          gte(ducks.quantity, quantity),
          isActive,
        ),
      )
      .orderBy(asc(ducks.price))
      .limit(1)
      .for('update');
    return duck;
  }

  async reduceStock(id: number, quantity: number): Promise<void> {
    await this.db
      .update(ducks)
      .set({ quantity: sql`${ducks.quantity} - ${quantity}` })
      .where(eq(ducks.id, id));
  }
}
