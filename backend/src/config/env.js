import 'dotenv/config';
import { z } from 'zod';

// Treat empty values (e.g. "DATABASE_URL=") as "not set"
const raw = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== '')
);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    CLIENT_URL: z.string().url(),

    DATABASE_URL: z.string().optional(),
    DB_HOST: z.string().default('localhost'),
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_NAME: z.string().default('ecommerce_db'),
    DB_USER: z.string().default('postgres'),
    DB_PASSWORD: z.string().optional(),
    DB_SSL: z.enum(['true', 'false']).default('false'),
    DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),

    JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_ACCESS_EXPIRES: z.string().default('15m'),
    REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    //Image Cloudinary
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
  })
  .refine((e) => e.DATABASE_URL || e.DB_PASSWORD, {
    message: 'Set either DATABASE_URL or DB_PASSWORD',
    path: ['DB_PASSWORD'],
  });

const parsed = envSchema.safeParse(raw);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.') || 'env'}: ${issue.message}`);
  }
  process.exit(1);
}

const env = parsed.data;
const isProd = env.NODE_ENV === 'production';

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd,
  port: env.PORT,
  clientUrl: env.CLIENT_URL,
  db: Object.freeze({
    url: env.DATABASE_URL,
    host: env.DB_HOST,
    port: env.DB_PORT,
    name: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: env.DB_SSL === 'true',
    poolMax: env.DB_POOL_MAX,
  }),
  jwt: Object.freeze({
    accessSecret: env.JWT_ACCESS_SECRET,
    accessExpires: env.JWT_ACCESS_EXPIRES,
    refreshDays: env.REFRESH_TOKEN_DAYS,
  }),
  bcryptRounds: env.BCRYPT_ROUNDS,
  cookie: Object.freeze({
    secure: isProd, // HTTPS-only in production
    sameSite: env.COOKIE_SAMESITE,
  }),
  // Image Cloudinary
  cloudinary: Object.freeze({
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
    enabled: Boolean(
      env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ),
  }),
});