import { z } from 'zod';

// "" or missing -> null
const optionalText = (max) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

// Money: 0 to 1 crore, rounded to 2 decimals
const money = z.coerce
  .number()
  .min(0, 'Must be 0 or more')
  .max(10_000_000, 'Too large')
  .transform((n) => Math.round(n * 100) / 100);

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  description: optionalText(1000),
  parent_id: z.coerce.number().int().positive().nullish().transform((v) => v ?? null),
  is_active: z.boolean().default(true),
});

export const productSchema = z
  .object({
    category_id: z.coerce.number().int().positive('Select a category'),
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200),
    sku: optionalText(64),
    short_description: optionalText(300),
    description: optionalText(10000),
    price: money,
    sale_price: money.nullish().transform((v) => v ?? null), // null = no discount
    stock_quantity: z.coerce.number().int().min(0).max(1_000_000).default(0),
    is_featured: z.boolean().default(false),
    is_active: z.boolean().default(true),
    specifications: z
      .record(z.string().trim().min(1).max(60), z.string().trim().max(300))
      .default({}),
  })
  .refine((d) => d.sale_price === null || d.sale_price < d.price, {
    message: 'Sale price must be lower than the price',
    path: ['sale_price'],
  });

const boolFlag = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');

export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(120).optional(), // category slug
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
  featured: boolFlag,
  inStock: boolFlag,
});