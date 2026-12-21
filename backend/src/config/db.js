import pg from 'pg';
import { env } from './env.js';

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.isProduction ? { rejectUnauthorized: false } : undefined,
  max: env.isProduction ? 5 : 10,
});

export function query(text, params) {
  return pool.query(text, params);
}

export function withReadSnapshot(fn) {
  return withTransaction(fn, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
}

export async function withTransaction(fn, begin = 'BEGIN') {
  const client = await pool.connect();
  try {
    await client.query(begin);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
