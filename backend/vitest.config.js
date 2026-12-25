import { defineConfig } from 'vitest/config';

// Test files run in parallel, each worker in its own throwaway database (see tests/helpers/databases.js).
export const MAX_WORKERS = 4;

export default defineConfig({
  test: {
    environment: 'node',
    maxWorkers: MAX_WORKERS,
    globalSetup: './tests/helpers/databases.js',
    setupFiles: './tests/helpers/useWorkerDatabase.js',
    testTimeout: 20000,
    hookTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      CORS_ORIGINS: 'http://localhost:5173',
      AUTH_RATE_LIMIT_MAX: '10000',
    },
  },
});
