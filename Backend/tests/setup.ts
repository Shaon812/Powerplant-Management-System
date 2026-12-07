import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.RATE_LIMIT_ENABLED = 'false';
process.env.REDIS_URL = '';

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
  process.env.APP_DATABASE_URL = testDatabaseUrl;
} else {
  process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@127.0.0.1:5432/powerplant360_test';
}

process.env.JWT_ACCESS_SECRET ??= 'test-only-secret-key-that-is-at-least-32-characters';
