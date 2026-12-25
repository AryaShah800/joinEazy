import pg from 'pg';
import { MAX_WORKERS } from '../../vitest.config.js';
import { TEST_DATABASE_URL, workerDatabaseUrl } from './testDatabaseUrl.js';

// The suite drops and recreates the schema, so it refuses anything not named as a test database.
export async function setup() {
  const name = new URL(TEST_DATABASE_URL).pathname.slice(1);
  if (!/^[a-z0-9_]*test[a-z0-9_]*$/.test(name)) {
    throw new Error(`TEST_DATABASE_URL must point at a test database, not "${name}".`);
  }
  const client = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await client.connect();
  try {
    for (let worker = 1; worker <= MAX_WORKERS; worker += 1) {
      const database = new URL(workerDatabaseUrl(worker)).pathname.slice(1);
      const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
      if (!rowCount) await client.query(`CREATE DATABASE "${database}"`);
    }
  } finally {
    await client.end();
  }
}
