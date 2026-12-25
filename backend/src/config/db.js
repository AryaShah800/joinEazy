import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';
import { env } from './env.js';

// TLS comes from the connection string (Neon URLs carry sslmode=require), so certificates are verified.
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: env.isProduction ? 5 : 10,
});

// An idle client whose connection drops (e.g. Neon scaling to zero) emits 'error' on the pool;
// unhandled, that crashes the process. The pool discards the client and reconnects on demand.
pool.on('error', (err) => console.error('idle database client error:', err.message));

// On Vercel Fluid compute, lets idle connections close before an instance is suspended.
if (process.env.VERCEL) attachDatabasePool(pool);

export function query(text, params) {
  return pool.query(text, params);
}

export function withReadSnapshot(fn) {
  return withTransaction(fn, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
}

// Until autovacuum analyses fresh tables, Postgres overestimates the dashboard joins and spends seconds
// JIT-compiling queries that read a few rows. SET LOCAL also works through Neon's transaction pooler.
export async function withTransaction(fn, begin = 'BEGIN') {
  const client = await pool.connect();
  let broken;
  try {
    await client.query(`${begin}; SET LOCAL jit = off`);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    // A failed ROLLBACK means the connection is unusable: keep the original error, and destroy the client.
    await client.query('ROLLBACK').catch((rollbackErr) => (broken = rollbackErr));
    throw err;
  } finally {
    client.release(broken);
  }
}
