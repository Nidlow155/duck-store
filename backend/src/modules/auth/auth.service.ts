import { AppError } from '../../shared/errors.js';
import { hashPassword, verifyPassword } from './password.js';
import type { SessionUser, TokenService } from './token.js';
import type { UserRepository } from './user.repository.js';

// Compared against when the username is unknown, so both failures take equally long
// and response times do not reveal which usernames exist.
const placeholderHash = hashPassword('placeholder');

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async logIn(username: string, password: string): Promise<{ user: SessionUser; token: string }> {
    const found = await this.users.findByUsername(username);
    const matches = await verifyPassword(password, found?.passwordHash ?? (await placeholderHash));
    if (!found || !matches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'The username or password is incorrect');
    }

    const user = { id: found.id, username: found.username, role: found.role };
    return { user, token: await this.tokens.sign(user) };
  }
}
