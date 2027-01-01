import { z } from 'zod';
import { AppError } from './errors.js';

export const MAX_INT = 2_147_483_647;

export const idSchema = z.coerce.number().int().positive().max(MAX_INT);

/** Validates untrusted input, turning failures into a 400 that lists each bad field. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  throw new AppError(
    400,
    'VALIDATION_ERROR',
    'The request is invalid',
    result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
  );
}
