import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import { withTransaction } from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { signAccessToken, generateOpaqueToken, hashToken } from '../utils/tokens.js';
import * as userModel from '../models/user.model.js';
import * as tokenModel from '../models/token.model.js';
import { sendPasswordResetEmail } from './email.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
// An old token arriving twice within this window is treated as a harmless
// double-request (e.g. two tabs), not theft.
const REUSE_GRACE_MS = 10_000;

// Compared against when the email doesn't exist, so "unknown user" and
// "wrong password" take the same time (blocks user enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync('timing-attack-dummy', config.bcryptRounds);

const stripSecrets = ({ password_hash, ...safeUser }) => safeUser;

const invalidSession = () =>
  ApiError.unauthorized('Session expired. Please log in again.', 'REFRESH_INVALID');

/** Create a refresh token row and return the RAW token (shown only once). */
const createRefreshSession = async (userId, familyId, meta, client) => {
  const refreshToken = generateOpaqueToken();
  const refreshExpiresAt = new Date(Date.now() + config.jwt.refreshDays * DAY_MS);
  await tokenModel.createRefreshToken(
    {
      userId,
      tokenHash: hashToken(refreshToken),
      familyId,
      expiresAt: refreshExpiresAt,
      userAgent: meta.userAgent,
      ip: meta.ip,
    },
    client
  );
  return { refreshToken, refreshExpiresAt };
};

/** Start a brand-new login session (new token family). */
const startSession = async (user, meta) => {
  const { refreshToken, refreshExpiresAt } = await createRefreshSession(
    user.id,
    crypto.randomUUID(),
    meta
  );
  return { user, accessToken: signAccessToken(user), refreshToken, refreshExpiresAt };
};

export const register = async ({ name, email, password, phone }, meta) => {
  if (await userModel.findByEmail(email)) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

  let user;
  try {
    user = await userModel.create({ name, email, passwordHash, phone });
  } catch (err) {
    // Two simultaneous registrations: the unique index is the real guard.
    if (err.code === '23505') {
      throw ApiError.conflict('An account with this email already exists');
    }
    throw err;
  }

  return startSession(user, meta);
};

export const login = async ({ email, password }, meta) => {
  const user = await userModel.findByEmail(email);

  const passwordOk = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !passwordOk) {
    // Same message for both cases so attackers can't learn which emails exist.
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.is_active) {
    throw ApiError.forbidden('Your account has been deactivated. Please contact support.');
  }

  await userModel.touchLastLogin(user.id);
  return startSession(stripSecrets(user), meta);
};

/**
 * Refresh-token ROTATION: every refresh invalidates the presented token and
 * issues a new one in the same family. If an already-used token shows up
 * again later, someone copied it, so the whole family is revoked.
 *
 * Note: we must not THROW inside the transaction when revoking the family,
 * because a throw would roll the revoke back. So the transaction returns a
 * result object and we throw after it commits.
 */
export const refreshSession = async (rawToken, meta) => {
  if (!rawToken) throw invalidSession();
  const tokenHash = hashToken(rawToken);

  const outcome = await withTransaction(async (client) => {
    const row = await tokenModel.findRefreshTokenForUpdate(tokenHash, client);
    if (!row) return { ok: false };

    if (row.revoked_at) {
      const age = Date.now() - new Date(row.revoked_at).getTime();
      if (age > REUSE_GRACE_MS) {
        await tokenModel.revokeFamily(row.family_id, client); // theft response
      }
      return { ok: false };
    }

    if (new Date(row.expires_at) <= new Date()) return { ok: false };

    const user = await userModel.findById(row.user_id, client);
    if (!user || !user.is_active) {
      await tokenModel.revokeFamily(row.family_id, client);
      return { ok: false };
    }

    await tokenModel.revokeRefreshToken(row.id, client);
    const next = await createRefreshSession(user.id, row.family_id, meta, client);
    return { ok: true, user, ...next };
  });

  if (!outcome.ok) throw invalidSession();

  return {
    user: outcome.user,
    accessToken: signAccessToken(outcome.user),
    refreshToken: outcome.refreshToken,
    refreshExpiresAt: outcome.refreshExpiresAt,
  };
};

export const logout = async (rawToken) => {
  if (rawToken) await tokenModel.revokeRefreshTokenByHash(hashToken(rawToken));
};

/**
 * Always resolves with no information about whether the email exists.
 * The email is NOT awaited, so response time doesn't leak it either.
 */
export const forgotPassword = async (email) => {
  const user = await userModel.findByEmail(email);
  if (!user || !user.is_active) return;

  await tokenModel.deleteUnusedResetTokens(user.id);

  const rawToken = generateOpaqueToken();
  await tokenModel.createResetToken({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  const resetUrl = `${config.clientUrl}/reset-password?token=${rawToken}`;
  sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl }).catch((err) =>
    console.error('Failed to send reset email:', err.message)
  );
};

export const resetPassword = async (rawToken, newPassword) => {
  const tokenHash = hashToken(rawToken);
  const passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);

  await withTransaction(async (client) => {
    const userId = await tokenModel.consumeResetToken(tokenHash, client);
    if (!userId) throw ApiError.badRequest('This reset link is invalid or has expired');

    await userModel.updatePassword(userId, passwordHash, client);
    // Log out every device: a reset usually means the old password leaked.
    await tokenModel.revokeAllRefreshTokensForUser(userId, client);
  });
};