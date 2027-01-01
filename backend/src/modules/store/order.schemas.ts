import { z } from 'zod';
import { COLORS, SHIPPING_MODES, SIZES } from '../../shared/enums.js';

export const createOrderSchema = z.strictObject({
  color: z.enum(COLORS),
  size: z.enum(SIZES),
  quantity: z.number().int().min(1).max(1_000_000),
  country: z.string().trim().min(1).max(100),
  shippingMode: z.enum(SHIPPING_MODES),
});

/** The optional Idempotency-Key header. */
export const idempotencyKeySchema = z.string().trim().min(1).max(100).optional();

export type CreateOrder = z.infer<typeof createOrderSchema>;
