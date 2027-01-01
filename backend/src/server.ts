import { createApp } from './app.js';
import { config } from './config.js';
import { createDatabase } from './db/client.js';

const { db } = createDatabase(config.databaseUrl);

createApp(db, config).listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${config.port}`);
});
