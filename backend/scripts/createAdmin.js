import bcrypt from 'bcryptjs';
import { config } from '../src/config/env.js';
import { pool, closePool } from '../src/config/db.js';

const [name, emailArg, password] = process.argv.slice(2);

if (!name || !emailArg || !password) {
  console.error('Usage: node scripts/createAdmin.js "Name" email@example.com \'Password123\'');
  process.exit(1);
}
if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
  console.error('Password must be 8-72 characters with at least one letter and one number.');
  process.exit(1);
}

const email = emailArg.trim().toLowerCase();

try {
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const existing = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);

  if (existing.rows[0]) {
    await pool.query(
      `UPDATE users SET role = 'admin', is_active = TRUE, password_hash = $2 WHERE id = $1`,
      [existing.rows[0].id, passwordHash]
    );
    console.log(`Existing user ${email} promoted to admin (password updated).`);
  } else {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')`,
      [name.trim(), email, passwordHash]
    );
    console.log(`Admin created: ${email}`);
  }
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  await closePool();
}