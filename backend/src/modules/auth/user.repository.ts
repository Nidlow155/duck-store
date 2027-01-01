import { eq } from 'drizzle-orm';
import type { Executor } from '../../db/client.js';
import { users, type User } from '../../db/schema.js';

export class UserRepository {
  constructor(private readonly db: Executor) {}

  async findByUsername(username: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.username, username));
    return user;
  }
}
