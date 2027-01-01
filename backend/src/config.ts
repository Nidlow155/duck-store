export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'mysql://duck:duck@127.0.0.1:3307/duckstore',
};
