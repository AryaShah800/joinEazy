import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/joineazy_test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      CORS_ORIGINS: 'http://localhost:5173',
      AUTH_RATE_LIMIT_MAX: '10000',
    },
  },
});
