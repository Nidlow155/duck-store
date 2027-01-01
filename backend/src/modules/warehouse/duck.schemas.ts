import { z } from 'zod';
import { COLORS, SIZES } from '../../shared/enums.js';
import { MAX_INT } from '../../shared/validation.js';

const price = z
  .number()
  .positive()
  .max(999_999.99)
  .refine((value) => Number(value.toFixed(2)) === value, 'Price can have at most 2 decimals');

const quantity = z.number().int().max(MAX_INT);

export const createDuckSchema = z.strictObject({
  color: z.enum(COLORS),
  size: z.enum(SIZES),
  price,
  quantity: quantity.min(1),
});

// Strict, so attempts to change color or size are rejected rather than ignored.
export const updateDuckSchema = z
  .strictObject({ price, quantity: quantity.min(0) })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Provide a price or quantity');

export type CreateDuck = z.infer<typeof createDuckSchema>;
export type UpdateDuck = z.infer<typeof updateDuckSchema>;
