import { pool } from '../../src/config/db.js';
import { migrate } from '../../src/db/migrate.js';
import { seed } from '../../src/db/seed.js';

export async function resetDatabase({ withSeed = true, upTo } = {}) {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await migrate({ silent: true, upTo });
  if (withSeed) await seed({ silent: true });
}

export async function count(table) {
  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM ${table}`);
  return rows[0].n;
}
