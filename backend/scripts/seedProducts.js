import { pool, closePool } from '../src/config/db.js';
import { slugify } from '../src/utils/slugify.js';

// [name, category slug, price, sale price, stock, featured, short, description, specs]
const items = [
  ['Wireless Bluetooth Headphones', 'electronics', 2999, 1999, 50, true, 'Over-ear, 30-hour battery', 'Comfortable over-ear headphones with deep bass, noise isolation and a 30-hour battery.', { Battery: '30 hours', Connectivity: 'Bluetooth 5.3', Weight: '250 g' }],
  ['Smart Fitness Watch', 'electronics', 4999, 3499, 30, true, 'Heart-rate, sleep and GPS tracking', 'Track workouts, sleep and notifications with a bright AMOLED display.', { Display: '1.4 inch AMOLED', 'Water resistance': '5 ATM' }],
  ['Portable Power Bank 20000mAh', 'electronics', 1999, null, 80, false, 'Fast charging, dual USB output', 'High-capacity power bank with 22.5W fast charging.', { Capacity: '20000 mAh', Ports: '2x USB-A, 1x USB-C' }],
  ['Classic Cotton T-Shirt', 'fashion', 799, 549, 120, true, 'Soft 100% cotton, regular fit', 'Everyday crew-neck t-shirt made from breathable combed cotton.', { Material: '100% cotton', Fit: 'Regular' }],
  ['Running Shoes', 'fashion', 3499, 2799, 40, false, 'Lightweight and cushioned', 'Breathable mesh running shoes with a responsive cushioned sole.', { Upper: 'Mesh', Sole: 'EVA' }],
  ['Non-Stick Cookware Set', 'home-kitchen', 3299, 2499, 25, true, '3-piece induction-friendly set', 'Durable non-stick pans with heat-resistant handles.', { Pieces: '3', Induction: 'Yes' }],
  ['Stainless Steel Water Bottle', 'home-kitchen', 699, null, 200, false, '1 litre, keeps drinks cold for 24 hours', 'Double-wall vacuum insulated bottle with a leak-proof cap.', { Capacity: '1 L', Material: 'Stainless steel' }],
  ['Vitamin C Face Serum', 'beauty', 899, 699, 60, true, 'Brightening serum for daily use', 'Lightweight serum with 10% Vitamin C for a brighter look.', { Volume: '30 ml', 'Skin type': 'All' }],
  ['Herbal Shampoo 500ml', 'beauty', 449, null, 90, false, 'Gentle daily shampoo', 'Sulphate-free herbal shampoo suitable for everyday use.', { Volume: '500 ml' }],
  ['The Art of Focus (Paperback)', 'books', 399, 299, 150, false, 'A practical guide to deep work', 'Simple, research-backed habits for staying focused in a noisy world.', { Pages: '256', Language: 'English' }],
  ['Yoga Mat 6mm', 'sports', 999, 749, 70, false, 'Non-slip, extra cushioning', 'Eco-friendly non-slip yoga mat with a carry strap.', { Thickness: '6 mm', Length: '183 cm' }],
  ['Adjustable Dumbbell Set', 'sports', 5999, 4999, 15, true, 'Adjustable up to 20 kg', 'Space-saving adjustable dumbbells for home workouts.', { 'Max weight': '20 kg' }],
];

try {
  let added = 0;
  for (const [name, categorySlug, price, sale, stock, featured, short, desc, specs] of items) {
    const slug = slugify(name);
    const { rows } = await pool.query(
      `INSERT INTO products
         (category_id, name, slug, short_description, description, price, sale_price,
          stock_quantity, specifications, is_featured)
       SELECT c.id, $2::text, $3::text, $4::text, $5::text, $6::numeric, $7::numeric,
              $8::int, $9::jsonb, $10::boolean
         FROM categories c WHERE c.slug = $1
       ON CONFLICT (slug) DO NOTHING
       RETURNING id`,
      [categorySlug, name, slug, short, desc, price, sale, stock, JSON.stringify(specs), featured]
    );
    if (!rows[0]) continue; // already exists, or category missing

    added += 1;
    for (let i = 0; i < 2; i += 1) {
      await pool.query(
        `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
         VALUES ($1, $2, $3, $4, $5)`,
        [rows[0].id, `https://picsum.photos/seed/${slug}-${i + 1}/800/800`, name, i, i === 0]
      );
    }
  }
  console.log(`Seeded ${added} new product(s).`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await closePool();
}