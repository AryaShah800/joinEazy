import { pool } from '../src/config/db.js';

const { rows } = await pool.query(`
  SELECT (SELECT count(*) FROM users)::int       AS users,
         (SELECT count(*) FROM groups)::int      AS groups,
         (SELECT count(*) FROM assignments)::int AS assignments,
         (SELECT count(*) FROM submissions)::int AS submissions,
         current_setting('server_version')       AS server_version,
         (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS ssl`);
console.log(rows[0]);
await pool.end();
