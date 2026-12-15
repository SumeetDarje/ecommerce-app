-- =====================================================================
-- E-Commerce Schema  |  PostgreSQL 16  |  21 tables
-- Run:  psql -U postgres -d ecommerce_db -f database\schema.sql
-- =====================================================================

-- ---------- Shared trigger function: keeps updated_at current --------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 1. AUTHENTICATION
-- =====================================================================

CREATE TABLE users (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           VARCHAR(100) NOT NULL,
  email          VARCHAR(255) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  role           VARCHAR(20)  NOT NULL DEFAULT 'customer',
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_users_role CHECK (role IN ('customer', 'admin'))
);
CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_role ON users (role);

-- Refresh tokens: only a SHA-256 hash is stored, never the raw token.
-- family_id groups a rotation chain so token reuse can revoke the family.
CREATE TABLE refresh_tokens (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(64)  NOT NULL UNIQUE,
  family_id   UUID         NOT NULL,
  expires_at  TIMESTAMPTZ  NOT NULL,
  revoked_at  TIMESTAMPTZ,
  user_agent  TEXT,
  ip_address  VARCHAR(45),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_refresh_tokens_user   ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);

CREATE TABLE password_reset_tokens (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(64)  NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_password_reset_user ON password_reset_tokens (user_id);

CREATE TABLE addresses (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name    VARCHAR(100) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  line1        VARCHAR(255) NOT NULL,
  line2        VARCHAR(255),
  city         VARCHAR(100) NOT NULL,
  state        VARCHAR(100) NOT NULL,
  postal_code  VARCHAR(10)  NOT NULL,
  country      VARCHAR(100) NOT NULL DEFAULT 'India',
  is_default   BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_addresses_user ON addresses (user_id);
-- At most one default address per user
CREATE UNIQUE INDEX uq_addresses_one_default_per_user
  ON addresses (user_id) WHERE is_default;

-- =====================================================================
-- 2. CATALOG
-- =====================================================================

CREATE TABLE categories (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id    INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name         VARCHAR(100) NOT NULL,
  slug         VARCHAR(120) NOT NULL UNIQUE,
  description  TEXT,
  image_url    TEXT,
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_categories_not_own_parent CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX idx_categories_parent ON categories (parent_id);

CREATE TABLE products (
  id                 INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- RESTRICT: a category that still has products cannot be deleted
  category_id        INTEGER       NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name               VARCHAR(200)  NOT NULL,
  slug               VARCHAR(220)  NOT NULL UNIQUE,
  sku                VARCHAR(64)   UNIQUE,
  short_description  VARCHAR(300),
  description        TEXT,
  price              NUMERIC(12,2) NOT NULL,   -- list price
  sale_price         NUMERIC(12,2),            -- NULL = no discount
  stock_quantity     INTEGER       NOT NULL DEFAULT 0,  -- used when has_variants = FALSE
  has_variants       BOOLEAN       NOT NULL DEFAULT FALSE,
  specifications     JSONB         NOT NULL DEFAULT '{}'::jsonb,
  is_featured        BOOLEAN       NOT NULL DEFAULT FALSE,
  is_active          BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_products_price      CHECK (price >= 0),
  CONSTRAINT chk_products_sale_price CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price < price)),
  CONSTRAINT chk_products_stock      CHECK (stock_quantity >= 0)
);
CREATE INDEX idx_products_listing  ON products (is_active, category_id, created_at DESC);
CREATE INDEX idx_products_price    ON products (price);
CREATE INDEX idx_products_featured ON products (created_at DESC) WHERE is_featured AND is_active;

CREATE TABLE product_images (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id  INTEGER      NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url   TEXT         NOT NULL,
  public_id   VARCHAR(255),            -- Cloudinary id, needed to delete the image
  alt_text    VARCHAR(255),
  sort_order  INTEGER      NOT NULL DEFAULT 0,
  is_primary  BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_product_images_product ON product_images (product_id, sort_order);
CREATE UNIQUE INDEX uq_product_images_one_primary
  ON product_images (product_id) WHERE is_primary;

-- Optional variants (size/color/...). price/sale_price NULL = inherit from product.
CREATE TABLE product_variants (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id      INTEGER       NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku             VARCHAR(64)   UNIQUE,
  label           VARCHAR(150)  NOT NULL,                 -- e.g. 'M / Black'
  attributes      JSONB         NOT NULL DEFAULT '{}'::jsonb,  -- {"size":"M","color":"Black"}
  price           NUMERIC(12,2),
  sale_price      NUMERIC(12,2),
  stock_quantity  INTEGER       NOT NULL DEFAULT 0,
  is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_variants_stock CHECK (stock_quantity >= 0),
  CONSTRAINT chk_variants_price CHECK (price IS NULL OR price >= 0),
  CONSTRAINT chk_variants_sale  CHECK (sale_price IS NULL OR price IS NULL OR sale_price < price),
  CONSTRAINT uq_variants_product_attributes UNIQUE (product_id, attributes)
);
CREATE INDEX idx_variants_product ON product_variants (product_id);

-- =====================================================================
-- 3. CART  (one cart per user; no prices stored)
-- =====================================================================

CREATE TABLE carts (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INTEGER      NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE cart_items (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cart_id     INTEGER      NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id  INTEGER      NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  INTEGER      REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity    INTEGER      NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_cart_items_quantity CHECK (quantity BETWEEN 1 AND 100)
);
-- Same product+variant can appear only once per cart (COALESCE handles NULL variant)
CREATE UNIQUE INDEX uq_cart_items_line
  ON cart_items (cart_id, product_id, COALESCE(variant_id, 0));
CREATE INDEX idx_cart_items_cart ON cart_items (cart_id);

-- =====================================================================
-- 4. COUPONS
-- =====================================================================

CREATE TABLE coupons (
  id                   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code                 VARCHAR(40)   NOT NULL,
  description          VARCHAR(255),
  discount_type        VARCHAR(20)   NOT NULL,
  discount_value       NUMERIC(12,2) NOT NULL,
  min_order_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  max_discount_amount  NUMERIC(12,2),          -- cap for percentage coupons
  usage_limit          INTEGER,                -- NULL = unlimited
  used_count           INTEGER       NOT NULL DEFAULT 0,
  starts_at            TIMESTAMPTZ,
  expires_at           TIMESTAMPTZ,
  is_active            BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_coupons_type  CHECK (discount_type IN ('percentage', 'fixed')),
  CONSTRAINT chk_coupons_value CHECK (discount_value > 0),
  CONSTRAINT chk_coupons_pct   CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CONSTRAINT chk_coupons_usage CHECK (usage_limit IS NULL OR used_count <= usage_limit)
);
CREATE UNIQUE INDEX uq_coupons_code_upper ON coupons (UPPER(code));

-- =====================================================================
-- 5. ORDERS & PAYMENTS
-- =====================================================================

CREATE SEQUENCE order_number_seq START 1001;

CREATE TABLE orders (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_number        VARCHAR(30) NOT NULL UNIQUE DEFAULT (
                        'ORD-' || TO_CHAR(NOW(), 'YYMMDD') || '-' ||
                        LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0')),
  -- RESTRICT: users are deactivated, never hard-deleted, so history is preserved
  user_id             INTEGER       NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  coupon_id           INTEGER       REFERENCES coupons(id) ON DELETE SET NULL,
  coupon_code         VARCHAR(40),

  -- Shipping snapshot (copied from the form at order time)
  customer_name       VARCHAR(100)  NOT NULL,
  customer_email      VARCHAR(255)  NOT NULL,
  customer_phone      VARCHAR(20)   NOT NULL,
  shipping_line1      VARCHAR(255)  NOT NULL,
  shipping_line2      VARCHAR(255),
  shipping_city       VARCHAR(100)  NOT NULL,
  shipping_state      VARCHAR(100)  NOT NULL,
  shipping_postal     VARCHAR(10)   NOT NULL,
  shipping_country    VARCHAR(100)  NOT NULL DEFAULT 'India',

  -- Money (all calculated by the backend)
  subtotal            NUMERIC(12,2) NOT NULL,           -- sum of list price x qty
  product_discount    NUMERIC(12,2) NOT NULL DEFAULT 0, -- list price vs sale price savings
  coupon_discount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  shipping_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount        NUMERIC(12,2) NOT NULL,

  payment_method      VARCHAR(20)   NOT NULL,
  order_status        VARCHAR(20)   NOT NULL DEFAULT 'pending',
  payment_status      VARCHAR(20)   NOT NULL DEFAULT 'pending',

  idempotency_key     VARCHAR(64),
  notes               TEXT,
  cancel_reason       TEXT,
  placed_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  delivered_at        TIMESTAMPTZ,
  cancelled_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_orders_method CHECK (payment_method IN ('cod', 'razorpay')),
  CONSTRAINT chk_orders_status CHECK (order_status IN
    ('pending','confirmed','processing','shipped','out_for_delivery','delivered','cancelled')),
  CONSTRAINT chk_orders_payment_status CHECK (payment_status IN
    ('pending','paid','failed','refunded')),
  CONSTRAINT chk_orders_amounts_nonneg CHECK (
    subtotal >= 0 AND product_discount >= 0 AND coupon_discount >= 0
    AND shipping_amount >= 0 AND total_amount >= 0),
  CONSTRAINT chk_orders_total_math CHECK (
    total_amount = subtotal - product_discount - coupon_discount + shipping_amount),
  CONSTRAINT uq_orders_user_idempotency UNIQUE (user_id, idempotency_key)
);
CREATE INDEX idx_orders_user_placed  ON orders (user_id, placed_at DESC);
CREATE INDEX idx_orders_status       ON orders (order_status);
CREATE INDEX idx_orders_payment      ON orders (payment_status);
CREATE INDEX idx_orders_placed_at    ON orders (placed_at);

CREATE TABLE order_items (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id      INTEGER       NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  -- SET NULL: deleting a product keeps the order line (the snapshot below survives)
  product_id    INTEGER       REFERENCES products(id) ON DELETE SET NULL,
  variant_id    INTEGER       REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name  VARCHAR(200)  NOT NULL,
  variant_label VARCHAR(150),
  sku           VARCHAR(64),
  image_url     TEXT,
  list_price    NUMERIC(12,2) NOT NULL,   -- price before discount, at order time
  unit_price    NUMERIC(12,2) NOT NULL,   -- price actually charged per unit
  quantity      INTEGER       NOT NULL,
  line_total    NUMERIC(12,2) NOT NULL,
  CONSTRAINT chk_order_items_qty   CHECK (quantity > 0),
  CONSTRAINT chk_order_items_price CHECK (unit_price >= 0 AND unit_price <= list_price),
  CONSTRAINT chk_order_items_total CHECK (line_total = unit_price * quantity)
);
CREATE INDEX idx_order_items_order   ON order_items (order_id);
CREATE INDEX idx_order_items_product ON order_items (product_id);

-- One order can have several payment attempts (e.g. a failed try, then a retry).
CREATE TABLE payments (
  id                    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id              INTEGER       NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  provider              VARCHAR(20)   NOT NULL,
  razorpay_order_id     VARCHAR(64)   UNIQUE,
  razorpay_payment_id   VARCHAR(64)   UNIQUE,   -- UNIQUE = same payment can't be recorded twice
  razorpay_signature    VARCHAR(255),
  amount                NUMERIC(12,2) NOT NULL,
  currency              CHAR(3)       NOT NULL DEFAULT 'INR',
  status                VARCHAR(20)   NOT NULL DEFAULT 'created',
  method                VARCHAR(30),             -- upi, card, netbanking, cod ...
  failure_reason        TEXT,
  refunded_amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
  raw_response          JSONB,
  paid_at               TIMESTAMPTZ,
  refunded_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_payments_provider CHECK (provider IN ('razorpay', 'cod')),
  CONSTRAINT chk_payments_status   CHECK (status IN ('created','paid','failed','refunded')),
  CONSTRAINT chk_payments_amount   CHECK (amount > 0),
  CONSTRAINT chk_payments_refund   CHECK (refunded_amount >= 0 AND refunded_amount <= amount)
);
CREATE INDEX idx_payments_order  ON payments (order_id);
CREATE INDEX idx_payments_status ON payments (status);
-- At most ONE successful payment per order, enforced by the database
CREATE UNIQUE INDEX uq_payments_one_paid_per_order
  ON payments (order_id) WHERE status = 'paid';

-- Razorpay webhook idempotency: the same event is never processed twice
CREATE TABLE payment_webhook_events (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider      VARCHAR(20)  NOT NULL,
  event_id      VARCHAR(100) NOT NULL,
  event_type    VARCHAR(80)  NOT NULL,
  payload       JSONB        NOT NULL,
  processed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_webhook_provider_event UNIQUE (provider, event_id)
);

CREATE TABLE order_status_history (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id    INTEGER      NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status VARCHAR(20),
  to_status   VARCHAR(20)  NOT NULL,
  note        TEXT,
  changed_by  INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_order_history_order ON order_status_history (order_id, created_at);

-- =====================================================================
-- 6. REVIEWS & CONTACT
-- =====================================================================

CREATE TABLE reviews (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id   INTEGER      NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id      INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating       SMALLINT     NOT NULL,
  title        VARCHAR(150),
  comment      TEXT,
  is_approved  BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uq_reviews_user_product UNIQUE (user_id, product_id)
);
CREATE INDEX idx_reviews_product ON reviews (product_id) WHERE is_approved;

CREATE TABLE contact_messages (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(255) NOT NULL,
  subject     VARCHAR(200),
  message     TEXT         NOT NULL,
  is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- 7. WEBSITE CUSTOMIZATION
-- =====================================================================

CREATE TABLE website_settings (
  setting_key    VARCHAR(100) PRIMARY KEY,
  setting_value  JSONB        NOT NULL,
  updated_by     INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE homepage_sections (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  section_key  VARCHAR(50)  NOT NULL UNIQUE,
  title        VARCHAR(150),
  subtitle     VARCHAR(255),
  config       JSONB        NOT NULL DEFAULT '{}'::jsonb,
  sort_order   INTEGER      NOT NULL DEFAULT 0,
  is_enabled   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE banners (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title            VARCHAR(150),
  subtitle         VARCHAR(255),
  image_url        TEXT         NOT NULL,
  image_public_id  VARCHAR(255),
  link_url         VARCHAR(500),
  button_text      VARCHAR(50),
  placement        VARCHAR(20)  NOT NULL DEFAULT 'hero',
  sort_order       INTEGER      NOT NULL DEFAULT 0,
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  starts_at        TIMESTAMPTZ,
  ends_at          TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_banners_placement CHECK (placement IN ('hero', 'promo', 'sidebar'))
);
CREATE INDEX idx_banners_active ON banners (placement, sort_order) WHERE is_active;

-- =====================================================================
-- 8. updated_at TRIGGERS (applied to every table that has the column)
-- =====================================================================

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','addresses','categories','products','product_variants','carts',
    'cart_items','coupons','orders','payments','reviews','website_settings',
    'homepage_sections','banners'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I
       FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t);
  END LOOP;
END $$;