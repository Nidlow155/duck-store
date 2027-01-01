import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';

export function createDatabase(url: string) {
  const pool = mysql.createPool(url);
  return { db: drizzle({ client: pool }), close: () => pool.end() };
}

export type Database = ReturnType<typeof createDatabase>['db'];
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Repositories accept either, so a service can run several of them in one transaction. */
export type Executor = Database | Transaction;
