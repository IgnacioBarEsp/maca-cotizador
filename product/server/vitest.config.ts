import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-pool-workers';
import { exportJWK, generateKeyPair } from 'jose';
import { defineConfig } from 'vitest/config';

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));
  // Test-only key pair: tokens are signed in the tests and the public half is served as Google's JWKS.
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  const publicJwk = { ...(await exportJWK(publicKey)), kid: 'spike-test-key', alg: 'RS256', use: 'sig' };
  const privateJwk = { ...(await exportJWK(privateKey)), kid: 'spike-test-key', alg: 'RS256' };
  // Test-only backup key pair (D-036): the Worker gets the public half, the restore drill the private one.
  const backup = (await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['wrapKey', 'unwrapKey'],
  )) as CryptoKeyPair;
  const backupPublicJwk = await crypto.subtle.exportKey('jwk', backup.publicKey);
  const backupPrivateJwk = await crypto.subtle.exportKey('jwk', backup.privateKey);

  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          d1Databases: ['OTHER_DB'],
          kvNamespaces: ['OTHER_KV'],
          bindings: {
            TEST_MIGRATIONS: migrations,
            TEST_SIGNING_JWK: JSON.stringify(privateJwk),
            BACKUP_PUBLIC_JWK: JSON.stringify(backupPublicJwk),
            TEST_BACKUP_PRIVATE_JWK: JSON.stringify(backupPrivateJwk),
            // The budget checks read the per-request D1 statement count (X-02 m7: off unless DIAGNOSTICS=1).
            DIAGNOSTICS: '1',
          },
          // No test reaches the network: only the JWKS URL answers, everything else fails.
          outboundService(request: Request) {
            if (request.url === GOOGLE_JWKS_URL) {
              return new Response(JSON.stringify({ keys: [publicJwk] }), { headers: { 'content-type': 'application/json' } });
            }
            return new Response('Salida de red bloqueada en las pruebas.', { status: 503 });
          },
        },
      }),
    ],
    test: {
      include: ['test/**/*.test.ts'],
      setupFiles: ['./test/setup.ts'],
      testTimeout: 180_000,
    },
  };
});
