/// <reference types="vite/client" />
import configSource from '../wrangler.app.jsonc?raw';
import { expect, it } from 'vitest';

it('keeps diagnostics disabled and the rate limiter bound in the deployment config', () => {
  // Preserve quoted strings when stripping line and block comments.
  const json = configSource.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, '$1');
  const config = JSON.parse(json) as {
    vars?: Record<string, unknown>;
    ratelimits?: { name?: string; namespace_id?: string; simple?: { limit?: number; period?: number } }[];
  };

  expect(Object.hasOwn(config.vars ?? {}, 'DIAGNOSTICS')).toBe(false);
  expect(config.ratelimits).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'RATE_LIMITER' }),
    expect.objectContaining({
      name: 'TRACK_RATE_LIMITER',
      namespace_id: '2473',
      simple: { limit: 10, period: 60 },
    }),
  ]));
  expect(config.vars?.PUBLIC_TRACK).toBe('1');
});

it('deploys the isolated entry with WORKSHOP_ID, and that entry keeps the backup cron and Workflow (A1)', async () => {
  const json = configSource.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, '$1');
  const config = JSON.parse(json) as {
    main?: string;
    vars?: Record<string, unknown>;
    workflows?: { binding?: string; class_name?: string }[];
    triggers?: { crons?: string[] };
  };

  expect(config.main).toBe('src/isolated.ts');
  expect(typeof config.vars?.WORKSHOP_ID).toBe('string');
  expect(config.workflows).toEqual(expect.arrayContaining([expect.objectContaining({ binding: 'BACKUP_WORKFLOW', class_name: 'BackupWorkflow' })]));
  expect(config.triggers?.crons).toEqual(['0 9 * * *']);
  const entry = await import('../src/isolated');
  expect(typeof entry.BackupWorkflow).toBe('function');
  expect(typeof entry.default.scheduled).toBe('function');
  expect(typeof entry.default.fetch).toBe('function');
});
