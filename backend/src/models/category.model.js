import { pool } from '../config/db.js';

export const listPublic = async () => {
  const { rows } = await pool.query(
    `SELECT c.id, c.parent_id, c.name, c.slug, c.description, c.image_url,
            (SELECT COUNT(*) FROM products p
              WHERE p.category_id = c.id AND p.is_active) AS product_count
       FROM categories c
      WHERE c.is_active
      ORDER BY c.name`
  );
  return rows;
};

export const listAll = async () => {
  const { rows } = await pool.query(
    `SELECT c.id, c.parent_id, parent.name AS parent_name, c.name, c.slug,
            c.description, c.is_active, c.created_at,
            (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
       FROM categories c
       LEFT JOIN categories parent ON parent.id = c.parent_id
      ORDER BY c.name`
  );
  return rows;
};

export const findById = async (id) => {
  const { rows } = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
  return rows[0] ?? null;
};

export const slugExists = async (slug) => {
  const { rowCount } = await pool.query('SELECT 1 FROM categories WHERE slug = $1', [slug]);
  return rowCount > 0;
};

export const create = async ({ name, slug, description, parent_id, is_active }) => {
  const { rows } = await pool.query(
    `INSERT INTO categories (name, slug, description, parent_id, is_active)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [name, slug, description, parent_id, is_active]
  );
  return rows[0];
};

export const update = async (id, { name, description, parent_id, is_active }) => {
  const { rows } = await pool.query(
    `UPDATE categories
        SET name = $1, description = $2, parent_id = $3, is_active = $4
      WHERE id = $5 RETURNING id`,
    [name, description, parent_id, is_active, id]
  );
  return rows[0] ?? null;
};

export const remove = async (id) => {
  const { rowCount } = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  return rowCount > 0;
};

export const countProducts = async (id) => {
  const { rows } = await pool.query(
    'SELECT COUNT(*) AS count FROM products WHERE category_id = $1',
    [id]
  );
  return rows[0].count;
};

export const countChildren = async (id) => {
  const { rows } = await pool.query(
    'SELECT COUNT(*) AS count FROM categories WHERE parent_id = $1',
    [id]
  );
  return rows[0].count;
};