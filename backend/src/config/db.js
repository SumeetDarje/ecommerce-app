import pg from 'pg';
import { config } from './env.js';

const { Pool, types } = pg;

// By default pg returns BIGINT (COUNT, SUM of ints) and NUMERIC as strings.
// Counts fit safely in a JS number. NUMERIC(12,2) money also fits, but
// all money ARITHMETIC will be done in SQL or rounded helpers (Stage 8/9).
types.setTypeParser(20, (value) => parseInt(value, 10)); // BIGINT
types.setTypeParser(1700, (value) => parseFloat(value)); // NUMERIC

const connectionOptions = config.db.url
  ? { connectionString: config.db.url }
  : {
      host: config.db.host,
      port: config.db.port,
      database: config.db.name,
      user: config.db.user,
      password: config.db.password,
    };

export const pool = new Pool({
  ...connectionOptions,
  ssl: config.db.ssl ? { rejectUnauthorized: true } : false,
  max: config.db.poolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

// Idle connections can be closed by the server (managed databases do this).
// Without this handler, such an event would crash the whole process.
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client:', err.message);
});

/**
 * Run one parameterized query using any free connection from the pool.
 * Always pass values in `params` ($1, $2, ...). Never build SQL by
 * concatenating user input.
 */
export const query = async (text, params = []) => {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  if (!config.isProd && duration > 200) {
    console.warn(`[slow query ${duration}ms] ${text.replace(/\s+/g, ' ').slice(0, 120)}`);
  }
  return result;
};

/**
 * Run several queries atomically. Inside the callback you MUST use the
 * `client` argument, not query(), so every statement shares one connection.
 *
 *   await withTransaction(async (client) => {
 *     await client.query('UPDATE ...', [..]);
 *     await client.query('INSERT ...', [..]);
 *   });
 *
 * If the callback throws, everything is rolled back.
 */
export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('ROLLBACK failed:', rollbackErr.message);
    }
    throw err;
  } finally {
    client.release();
  }
};

export const checkConnection = async () => {
  const { rows } = await pool.query(
    'SELECT current_database() AS database, NOW() AS time'
  );
  return rows[0];
};

export const closePool = () => pool.end();