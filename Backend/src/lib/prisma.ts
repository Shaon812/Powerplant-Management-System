import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.ts';
import { PrismaClient } from '../generated/prisma/client.ts';

const connectionString = env.APP_DATABASE_URL ?? env.DATABASE_URL;

const adapter = new PrismaPg({
  connectionString,
  max: 10,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
  allowExitOnIdle: false,
});

// Integration tests may run against a remote database with high round-trip
// latency. Raise the interactive-transaction budget there so multi-query
// transactions do not fail with P2028 (transaction already closed).
const transactionOptions =
  env.NODE_ENV === 'test' ? { maxWait: 30_000, timeout: 60_000 } : undefined;

export const prisma = new PrismaClient({
  adapter,
  ...(transactionOptions ? { transactionOptions } : {}),
});
