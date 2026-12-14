/// <reference types="vite/client" />
import configSource from '../wrangler.app.jsonc?raw';
import { expect, it } from 'vitest';

it('keeps diagnostics disabled and the rate limiter bound in the deployment config', () => {
  // Preserve quoted strings when stripping line and block comments.
  const json = configSource.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, '$1');
  const config = JSON.parse(json) as {
    vars?: Record<string, unknown>;
    ratelimits?: { name?: string }[];
  };

  expect(Object.hasOwn(config.vars ?? {}, 'DIAGNOSTICS')).toBe(false);
  expect(config.ratelimits).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'RATE_LIMITER' })]));
});
