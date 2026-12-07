process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET ??= 'test-only-secret-key-that-is-at-least-32-characters';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@127.0.0.1:5432/powerplant360_test';
process.env.RATE_LIMIT_ENABLED = 'false';
process.env.LOG_LEVEL = 'silent';
