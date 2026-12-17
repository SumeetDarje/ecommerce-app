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

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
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
});