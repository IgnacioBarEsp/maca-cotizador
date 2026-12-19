import type { D1Migration } from '@cloudflare/vitest-pool-workers';
import type { Env as WorkerEnv } from '../src/env';

declare module '*.sql?raw' {
  const content: string;
  export default content;
}

declare global {
  namespace Cloudflare {
    interface Env extends WorkerEnv {
      TEST_MIGRATIONS: D1Migration[];
      OTHER_DB: D1Database;
      OTHER_KV: KVNamespace;
      TEST_SIGNING_JWK: string;
      TEST_BACKUP_PRIVATE_JWK: string;
    }
  }
}
