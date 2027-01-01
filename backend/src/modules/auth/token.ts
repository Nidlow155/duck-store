import { jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { ROLES } from '../../shared/enums.js';

export const TOKEN_LIFETIME_SECONDS = 60 * 60;
const ALGORITHM = 'HS256';

const sessionUserSchema = z.object({
  id: z.coerce.number().int(),
  username: z.string(),
  role: z.enum(ROLES),
});

/** What a token says about its owner. It never includes the password hash. */
export type SessionUser = z.infer<typeof sessionUserSchema>;

export class TokenService {
  private readonly key: Uint8Array;

  constructor(secret: string) {
    this.key = new TextEncoder().encode(secret);
  }

  sign({ id, username, role }: SessionUser): Promise<string> {
    return new SignJWT({ username, role })
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(String(id))
      .setIssuedAt()
      .setExpirationTime(`${TOKEN_LIFETIME_SECONDS}s`)
      .sign(this.key);
  }

  /** Returns undefined for a token that is expired, altered or malformed. */
  async verify(token: string): Promise<SessionUser | undefined> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: [ALGORITHM] });
      return sessionUserSchema.parse({ ...payload, id: payload.sub });
    } catch {
      return undefined;
    }
  }
}
