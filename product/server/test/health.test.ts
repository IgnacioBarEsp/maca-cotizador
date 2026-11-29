import { SELF } from 'cloudflare:test';
import { expect, it } from 'vitest';

it('el Worker tiene una sonda pública propia sin devolver la página ni pedir sesión', async () => {
  const response = await SELF.fetch('https://qa.example.invalid/health');
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(response.headers.get('content-type')).toContain('text/plain');
  expect(await response.text()).toBe('ok');
});
