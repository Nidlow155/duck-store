import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, notFound } from './errors.js';

export const routeNotFound: RequestHandler = (req) => {
  throw notFound(`No route for ${req.method} ${req.path}`);
};

/** Express and its body parser mark client mistakes, such as malformed JSON, with a 4xx status. */
function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error && 'status' in error) {
    const { status } = error;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return new AppError(status, 'BAD_REQUEST', error.message);
    }
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
}

// Express recognizes error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const appError = toAppError(error);
  if (appError.status >= 500) console.error(error);

  const { status, code, message, details } = appError;
  res.status(status).json({ error: { code, message, details } });
};
