import { pool } from '../config/db.js';

const exec = (client) => client ?? pool;

// ---------- Refresh tokens ----------

export const createRefreshToken = (
  { userId, tokenHash, familyId, expiresAt, userAgent, ip },
  client
) =>
  exec(client).query(
    `INSERT INTO refresh_tokens
       (user_id, token_hash, family_id, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, tokenHash, familyId, expiresAt, userAgent, ip]
  );

// FOR UPDATE locks the row so two simultaneous refreshes are processed one by one.
export const findRefreshTokenForUpdate = async (tokenHash, client) => {
  const { rows } = await exec(client).query(
    'SELECT * FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE',
    [tokenHash]
  );
  return rows[0] ?? null;
};

export const revokeRefreshToken = (id, client) =>
  exec(client).query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1 AND revoked_at IS NULL',
    [id]
  );

export const revokeFamily = (familyId, client) =>
  exec(client).query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1 AND revoked_at IS NULL',
    [familyId]
  );

export const revokeAllRefreshTokensForUser = (userId, client) =>
  exec(client).query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId]
  );

export const revokeRefreshTokenByHash = (tokenHash, client) =>
  exec(client).query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
    [tokenHash]
  );

// ---------- Password reset tokens ----------

export const deleteUnusedResetTokens = (userId, client) =>
  exec(client).query(
    'DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL',
    [userId]
  );

export const createResetToken = ({ userId, tokenHash, expiresAt }, client) =>
  exec(client).query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );

// Atomic "use once": the UPDATE only matches an unused, unexpired token,
// so two requests with the same token can never both succeed.
export const consumeResetToken = async (tokenHash, client) => {
  const { rows } = await exec(client).query(
    `UPDATE password_reset_tokens
        SET used_at = NOW()
      WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
      RETURNING user_id`,
    [tokenHash]
  );
  return rows[0]?.user_id ?? null;
};