import { defineConfig } from 'vitest/config';

// Remote checks against the deployed development Worker. They run only on purpose (see README).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test-remote/**/*.test.ts'],
    testTimeout: 180_000,
    hookTimeout: 180_000,
    fileParallelism: false,
  },
});
