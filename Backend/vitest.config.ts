import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/setup.ts'],
    fileParallelism: false,
    // Integration tests talk to a remote PostgreSQL instance, so a single test
    // can take minutes when latency is high. Hooks (schema reset + RBAC seed)
    // are the slowest part.
    hookTimeout: 300_000,
    testTimeout: 180_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['src/generated/**', 'tests/**', 'dist/**'],
    },
  },
});
