// Orquestador's rule (#262): when a screen reads a new field of the session, its walkthrough fixture gets it in the same
// commit. Without it the Edge walkthrough of «Tu cuenta» failed on `recovered`, which only the app filled.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const fixture = readFileSync(join(__dirname, '../../scripts/fixtures/settings-routes.tsx'), 'utf8');
const apiObject = fixture.slice(fixture.indexOf('  const api = {'), fixture.indexOf('} as unknown as SessionApi;'));
// Spread into the fixture's session from its seed (`...data`) and its notices (`...notices`).
const SPREAD = ['catalog', 'quoteData', 'orderData', 'failed', 'conflicts', 'erasingFailed'];

it.each(['DeviceScreen.tsx'])('the settings fixture gives %s every session field it reads', (screen) => {
  const source = readFileSync(join(__dirname, screen), 'utf8');
  const fields = [...new Set([...source.matchAll(/\bapi\.(\w+)/g)].map(([, name]) => name!))];
  const missing = fields.filter((name) => !SPREAD.includes(name) && !new RegExp(`(^|[\\s{,])${name}(:|,|\\s*\\(|\\n)`, 'm').test(apiObject));
  expect(missing).toEqual([]);
});
