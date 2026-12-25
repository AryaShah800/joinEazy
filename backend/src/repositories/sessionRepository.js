import { query } from '../config/db.js';

export async function revoke(jti, expiresAt) {
  await query('DELETE FROM revoked_tokens WHERE expires_at < now()');
  await query('INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1, $2) ON CONFLICT DO NOTHING', [jti, expiresAt]);
}

export async function isRevoked(jti) {
  const { rowCount } = await query('SELECT 1 FROM revoked_tokens WHERE jti = $1', [jti]);
  return rowCount > 0;
}
