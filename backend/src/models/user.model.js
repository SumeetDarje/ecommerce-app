import { pool } from '../config/db.js';

// All SQL touching `users` lives in this file.
// `client` is optional: pass a transaction client, or omit to use the pool.
const exec = (client) => client ?? pool;

const PUBLIC = 'id, name, email, phone, role, is_active, created_at';

export const findByEmail = async (email, client) => {
  const { rows } = await exec(client).query(
    `SELECT ${PUBLIC}, password_hash FROM users WHERE LOWER(email) = $1`,
    [email.toLowerCase()]
  );
  return rows[0] ?? null;
};

export const findById = async (id, client) => {
  const { rows } = await exec(client).query(
    `SELECT ${PUBLIC} FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
};

export const create = async ({ name, email, passwordHash, phone }, client) => {
  const { rows } = await exec(client).query(
    `INSERT INTO users (name, email, password_hash, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC}`,
    [name, email, passwordHash, phone ?? null]
  );
  return rows[0];
};

export const touchLastLogin = (id, client) =>
  exec(client).query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [id]);

export const updatePassword = (id, passwordHash, client) =>
  exec(client).query('UPDATE users SET password_hash = $1 WHERE id = $2', [
    passwordHash,
    id,
  ]);