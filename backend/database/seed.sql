-- =====================================================================
-- Seed data  |  Run:  psql -U postgres -d ecommerce_db -f database\seed.sql
-- =====================================================================

INSERT INTO website_settings (setting_key, setting_value) VALUES
('general',  '{"site_name":"ShopEase","tagline":"Everything you love, delivered","description":"Your one-stop online store.","logo_url":null,"favicon_url":null}'),
('theme',    '{"primary_color":"#4f46e5","secondary_color":"#0f172a","accent_color":"#f59e0b","font_family":"Inter"}'),
('contact',  '{"email":"support@example.com","phone":"+91 90000 00000","address":"Your store address here","working_hours":"Mon-Sat, 10:00 - 18:00"}'),
('social',   '{"facebook":"","instagram":"","twitter":"","youtube":""}'),
('shipping', '{"flat_fee":49,"free_shipping_threshold":999,"cod_enabled":true,"cod_fee":0}'),
('promo',    '{"enabled":true,"text":"Free shipping on orders above Rs. 999"}'),
('footer',   '{"about_text":"ShopEase brings quality products to your doorstep.","copyright_text":"All rights reserved."}'),
('pages',    '{"about_us":"<p>Write your About Us content from the admin dashboard.</p>","terms":"<p>Terms and Conditions go here.</p>","privacy":"<p>Privacy Policy goes here.</p>"}')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO homepage_sections (section_key, title, subtitle, config, sort_order, is_enabled) VALUES
('hero',              'Hero Banner',        NULL,                              '{"headline":"Discover Products You Will Love","subheadline":"Quality, style and great prices in one place.","button_text":"Shop Now","button_link":"/shop"}', 1, TRUE),
('categories',        'Shop by Category',   'Find what you are looking for',   '{"limit":6}', 2, TRUE),
('featured_products', 'Featured Products',  'Hand-picked for you',             '{"limit":8}', 3, TRUE),
('new_arrivals',      'New Arrivals',       'Fresh in store',                  '{"limit":8}', 4, TRUE),
('best_sellers',      'Best Sellers',       'Customer favourites',             '{"limit":8}', 5, TRUE),
('promo_strip',       'Special Offers',     NULL,                              '{}',          6, TRUE)
ON CONFLICT (section_key) DO NOTHING;

INSERT INTO categories (name, slug, description) VALUES
('Electronics',     'electronics',     'Gadgets, audio and accessories'),
('Fashion',         'fashion',         'Clothing, footwear and accessories'),
('Home & Kitchen',  'home-kitchen',    'Everything for your home'),
('Beauty',          'beauty',          'Skincare, makeup and grooming'),
('Books',           'books',           'Fiction, non-fiction and more'),
('Sports',          'sports',          'Fitness and outdoor gear')
ON CONFLICT (slug) DO NOTHING;