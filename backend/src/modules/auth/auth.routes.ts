import { Router, type CookieOptions } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { AppError } from '../../shared/errors.js';
import { parse } from '../../shared/validation.js';
import { currentUser, SESSION_COOKIE } from './auth.middleware.js';
import type { AuthService } from './auth.service.js';
import { TOKEN_LIFETIME_SECONDS } from './token.js';

export const MAX_FAILED_LOGINS = 10;

const loginSchema = z.strictObject({
  username: z.string().min(1).max(50),
  password: z.string().min(1).max(200),
});

export function authRoutes(service: AuthService, secureCookies: boolean): Router {
  const router = Router();

  const cookieOptions: CookieOptions = {
    httpOnly: true, // Page scripts cannot read the token.
    sameSite: 'strict', // Other sites cannot make requests with it.
    secure: secureCookies,
  };

  const limitFailedLogins = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: MAX_FAILED_LOGINS,
    skipSuccessfulRequests: true,
    handler: () => {
      throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed logins. Try again later');
    },
  });

  router.post('/login', limitFailedLogins, async (req, res) => {
    const { username, password } = parse(loginSchema, req.body);
    const { user, token } = await service.logIn(username, password);
    res
      .cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: TOKEN_LIFETIME_SECONDS * 1000 })
      .json({ user, token });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, cookieOptions).status(204).end();
  });

  // Being logged out is a normal answer here, not an error.
  router.get('/session', (_req, res) => {
    res.json({ user: currentUser(res) ?? null });
  });

  return router;
}
