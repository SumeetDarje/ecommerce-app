import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * Access token payload: { sub: "<user id>", role, iat, exp }.
 * No email, no password, nothing sensitive: a JWT is readable by anyone
 * (it is signed, not encrypted).
 */
export const signAccessToken = (user) =>
  jwt.sign({ role: user.role }, config.jwt.accessSecret, {
    subject: String(user.id),
    expiresIn: config.jwt.accessExpires,
    algorithm: 'HS256',
  });

// Pinning the algorithm blocks "alg: none" and algorithm-confusion attacks.
export const verifyAccessToken = (token) =>
  jwt.verify(token, config.jwt.accessSecret, { algorithms: ['HS256'] });

// Random, unguessable token for refresh and password-reset (not a JWT).
export const generateOpaqueToken = () => crypto.randomBytes(48).toString('base64url');

// SHA-256 hex = 64 chars, matches VARCHAR(64) token_hash columns.
// A fast hash is fine here: the input is 384 random bits, not a human password.
export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');