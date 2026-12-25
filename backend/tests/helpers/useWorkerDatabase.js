import { workerDatabaseUrl } from './testDatabaseUrl.js';

process.env.DATABASE_URL = workerDatabaseUrl(process.env.VITEST_POOL_ID);
