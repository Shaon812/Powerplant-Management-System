import 'dotenv/config';
import { z } from 'zod';

const booleanString = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  LOG_LEVEL: z.string().default('info'),
  TRUST_PROXY: booleanString.default(false),
  RATE_LIMIT_ENABLED: booleanString.default(true),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  APP_DATABASE_URL: z.string().optional(),
  TEST_DATABASE_URL: z.string().optional(),

  REDIS_URL: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  REFRESH_TOKEN_ABSOLUTE_DAYS: z.coerce.number().int().positive().default(30),
  COOKIE_SECURE: booleanString.default(false),
  COOKIE_DOMAIN: z.string().optional(),

  FIREBASE_PROJECT_ID: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Document binary storage. `local` writes to DOCUMENT_STORAGE_DIR; `vercel-blob`
  // uses a private Vercel Blob store (required on Vercel, which has no persistent disk).
  DOCUMENT_STORAGE_DRIVER: z.enum(['local', 'vercel-blob']).default('local'),
  DOCUMENT_STORAGE_DIR: z.string().min(1).default('storage/documents'),

  // Shared secret for Vercel Cron / external schedulers calling /internal/jobs/*.
  CRON_SECRET: z.string().min(16).optional(),

  // Outbound email (optional; EMAIL notifications stay in the outbox when unset).
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanString.default(false),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).default('PowerPlant360 <no-reply@powerplant360.local>'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = JSON.stringify(parsed.error.flatten().fieldErrors, null, 2);
  process.stderr.write(`Invalid environment configuration:\n${details}\n`);
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
