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

export const prisma = new PrismaClient({ adapter });
