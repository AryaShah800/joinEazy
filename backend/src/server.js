import { createApp } from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';

const server = createApp().listen(env.PORT, () => {
  console.log(`Joineazy API listening on port ${env.PORT}`);
});

function shutdown() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
