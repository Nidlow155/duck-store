import type { RequestHandler, Response } from 'express';
import type { Role } from '../../shared/enums.js';
import { AppError } from '../../shared/errors.js';
import type { SessionUser, TokenService } from './token.js';

export const SESSION_COOKIE = 'session';

/** Browsers send the cookie. Other API clients can send "Authorization: Bearer <token>". */
function readToken(authorization = '', cookies = ''): string | undefined {
  const bearer = /^Bearer (\S+)$/i.exec(authorization)?.[1];
  return bearer ?? new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]+)`).exec(cookies)?.[1];
}

/** Identifies the user on every request. It blocks nothing: that is up to requireRole. */
export function authenticate(tokens: TokenService): RequestHandler {
  return async (req, res, next) => {
    const token = readToken(req.headers.authorization, req.headers.cookie);
    res.locals.user = token ? await tokens.verify(token) : undefined;
    next();
  };
}

export const currentUser = (res: Response): SessionUser | undefined => res.locals.user;

export function requireRole(...roles: Role[]): RequestHandler {
  return (_req, res, next) => {
    const user = currentUser(res);
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Log in to continue');
    if (!roles.includes(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'Your role does not allow this');
    }
    next();
  };
}
