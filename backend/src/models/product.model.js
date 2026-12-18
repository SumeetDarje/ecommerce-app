import { pool } from '../config/db.js';

// Effective price: the sale price when set, otherwise the list price.
const PRICE_SQL = 'COALESCE(p.sale_price, p.price)';

// Stock: products with variants sum their active variants.
const STOCK_SQL = `CASE WHEN p.has_variants
  THEN COALESCE((SELECT SUM(v.stock_quantity) FROM product_variants v
                  WHERE v.product_id = p.id AND v.is_active), 0)
  ELSE p.stock_quantity END`;

const IMAGE_SQL = `(SELECT i.image_url FROM product_images i
                     WHERE i.product_id = p.id
                     ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1)`;

const CARD_COLUMNS = `
  p.id, p.name, p.slug, p.sku, p.short_description, p.price, p.sale_price,
  ${PRICE_SQL} AS effective_price,
  p.is_featured, p.is_active, p.has_variants,
  c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
  ${STOCK_SQL} AS stock, ${IMAGE_SQL} AS image_url, p.created_at`;

const DETAIL_COLUMNS = `${CARD_COLUMNS}, p.description, p.specifications, p.stock_quantity`;

// ORDER BY cannot use $1 parameters, so we map a validated key to fixed SQL.
// User input is never concatenated into the query.
const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  popular: 'p.created_at DESC, p.id DESC', // real sales ranking arrives with orders (Stage 12)
  price_asc: `${PRICE_SQL} ASC, p.id ASC`,
  price_desc: `${PRICE_SQL} DESC, p.id DESC`,
  name_asc: 'p.name ASC, p.id ASC',
};

// Make user text safe inside ILIKE: % and _ are wildcards, \ is the escape.
const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

export const list = async (filters, { admin = false } = {}) => {
  const { search, category, minPrice, maxPrice, inStock, featured, sort, page, limit } = filters;
  const params = [];
  const add = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  const where = [];
  if (!admin) where.push('p.is_active = TRUE', 'c.is_active = TRUE');
  if (search) {
    const p = add(`%${escapeLike(search)}%`);
    where.push(`(p.name ILIKE ${p} OR p.short_description ILIKE ${p} OR p.sku ILIKE ${p})`);
  }
  if (category) {
    // a parent category also matches its subcategories' products
    const p = add(category);
    where.push(`(c.slug = ${p} OR c.parent_id = (SELECT id FROM categories WHERE slug = ${p}))`);
  }
  if (minPrice !== undefined) where.push(`${PRICE_SQL} >= ${add(minPrice)}`);
  if (maxPrice !== undefined) where.push(`${PRICE_SQL} <= ${add(maxPrice)}`);
  if (featured) where.push('p.is_featured = TRUE');
  if (inStock) where.push(`${STOCK_SQL} > 0`);

  const from = `FROM products p JOIN categories c ON c.id = p.category_id
                ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`;

  const { rows: countRows } = await pool.query(`SELECT COUNT(*) AS count ${from}`, params);

  const limitParam = add(limit);
  const offsetParam = add((page - 1) * limit);
  const { rows } = await pool.query(
    `SELECT ${CARD_COLUMNS} ${from}
      ORDER BY ${SORTS[sort] ?? SORTS.newest}
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params
  );

  return { rows, total: countRows[0].count };
};

export const findOne = async ({ id, slug, publicOnly = false }) => {
  const condition = id != null ? 'p.id = $1' : 'p.slug = $1';
  const visibility = publicOnly ? 'AND p.is_active = TRUE AND c.is_active = TRUE' : '';
  const { rows } = await pool.query(
    `SELECT ${DETAIL_COLUMNS}
       FROM products p JOIN categories c ON c.id = p.category_id
      WHERE ${condition} ${visibility}`,
    [id ?? slug]
  );
  return rows[0] ?? null;
};

export const listRelated = async (productId, categoryId, limit = 4) => {
  const { rows } = await pool.query(
    `SELECT ${CARD_COLUMNS}
       FROM products p JOIN categories c ON c.id = p.category_id
      WHERE p.category_id = $1 AND p.id <> $2 AND p.is_active AND c.is_active
      ORDER BY p.is_featured DESC, p.created_at DESC
      LIMIT $3`,
    [categoryId, productId, limit]
  );
  return rows;
};

export const slugExists = async (slug) => {
  const { rowCount } = await pool.query('SELECT 1 FROM products WHERE slug = $1', [slug]);
  return rowCount > 0;
};

export const create = async (d) => {
  const { rows } = await pool.query(
    `INSERT INTO products
       (category_id, name, slug, sku, short_description, description, price,
        sale_price, stock_quantity, specifications, is_featured, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12)
     RETURNING id`,
    [
      d.category_id, d.name, d.slug, d.sku, d.short_description, d.description,
      d.price, d.sale_price, d.stock_quantity, JSON.stringify(d.specifications),
      d.is_featured, d.is_active,
    ]
  );
  return rows[0];
};

export const update = async (id, d) => {
  const { rows } = await pool.query(
    `UPDATE products
        SET category_id = $1, name = $2, sku = $3, short_description = $4,
            description = $5, price = $6, sale_price = $7, stock_quantity = $8,
            specifications = $9::jsonb, is_featured = $10, is_active = $11
      WHERE id = $12
      RETURNING id`,
    [
      d.category_id, d.name, d.sku, d.short_description, d.description,
      d.price, d.sale_price, d.stock_quantity, JSON.stringify(d.specifications),
      d.is_featured, d.is_active, id,
    ]
  );
  return rows[0] ?? null;
};

export const remove = async (id) => {
  const { rowCount } = await pool.query('DELETE FROM products WHERE id = $1', [id]);
  return rowCount > 0;
};

// ---------- Images ----------

export const getImages = async (productId, client = pool) => {
  const { rows } = await client.query(
    `SELECT id, image_url, public_id, alt_text, sort_order, is_primary
       FROM product_images WHERE product_id = $1
      ORDER BY is_primary DESC, sort_order, id`,
    [productId]
  );
  return rows;
};

export const countImages = async (productId, client = pool) => {
  const { rows } = await client.query(
    'SELECT COUNT(*) AS count FROM product_images WHERE product_id = $1',
    [productId]
  );
  return rows[0].count;
};

export const nextSortOrder = async (productId, client = pool) => {
  const { rows } = await client.query(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM product_images WHERE product_id = $1',
    [productId]
  );
  return rows[0].next;
};

export const addImage = (
  { productId, url, publicId, altText, sortOrder, isPrimary },
  client = pool
) =>
  client.query(
    `INSERT INTO product_images (product_id, image_url, public_id, alt_text, sort_order, is_primary)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [productId, url, publicId, altText, sortOrder, isPrimary]
  );

export const findImage = async (productId, imageId, client = pool) => {
  const { rows } = await client.query(
    'SELECT * FROM product_images WHERE id = $1 AND product_id = $2',
    [imageId, productId]
  );
  return rows[0] ?? null;
};

export const deleteImage = (imageId, client = pool) =>
  client.query('DELETE FROM product_images WHERE id = $1', [imageId]);

export const clearPrimary = (productId, client = pool) =>
  client.query('UPDATE product_images SET is_primary = FALSE WHERE product_id = $1', [productId]);

export const markPrimary = (imageId, client = pool) =>
  client.query('UPDATE product_images SET is_primary = TRUE WHERE id = $1', [imageId]);

export const promoteFirstImage = (productId, client = pool) =>
  client.query(
    `UPDATE product_images SET is_primary = TRUE
      WHERE id = (SELECT id FROM product_images WHERE product_id = $1
                  ORDER BY sort_order, id LIMIT 1)`,
    [productId]
  );