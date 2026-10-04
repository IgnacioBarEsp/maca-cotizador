// Helpers for the remote spike checks: run SQL on the development D1 through the logged-in wrangler.
// Only fictitious test data; credentials always live outside the repository.
import { execSync } from 'node:child_process';
import path from 'node:path';

export const serverDir = path.resolve(import.meta.dirname, '..');
export const repoRoot = path.resolve(serverDir, '../../..');

export function d1(args) {
  return execSync(`npx --no-install wrangler d1 execute maca-spike-sync --remote -c wrangler.deploy.jsonc ${args}`, {
    cwd: serverDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
}

/** Runs one read-only or fixture statement and returns its rows. Values must already be validated. */
export function query(sql) {
  const output = d1(`--json --command "${sql.replace(/"/g, '\\"')}"`);
  return JSON.parse(output.slice(output.indexOf('[')))[0].results;
}

export function outsideRepo(dir) {
  const resolved = path.resolve(dir);
  if (!path.relative(repoRoot, resolved).startsWith('..')) {
    throw new Error('Las credenciales de prueba deben guardarse fuera del repositorio.');
  }
  return resolved;
}
