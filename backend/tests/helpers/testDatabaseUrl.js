export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/joineazy_test';

export function workerDatabaseUrl(worker) {
  const url = new URL(TEST_DATABASE_URL);
  url.pathname += `_${worker}`;
  return url.href;
}
