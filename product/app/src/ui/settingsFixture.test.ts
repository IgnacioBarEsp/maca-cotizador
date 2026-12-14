// Orquestador's rule (#262): when a screen reads a new field of the session, its walkthrough fixture gets it in the same
// commit. Without it the Edge walkthrough of «Tu cuenta» failed on `recovered`, which only the app filled.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { formatShopTime } from '../catalog/format';
import { savingSummary } from './saveStatus';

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

it('?cambio reaches the decision as the app does: typing the e-mail and password and «Entrar con mi cuenta» (#262)', () => {
  // No decision is waiting when the screen opens; the fixture's link() opens it, and keeps the e-mail it was given.
  expect(fixture).toContain('useState<typeof SWITCH_PROMPT | null>(null);');
  expect(apiObject).toMatch(/if \(!keepUnsent\) \{\s*setSwitchPrompt\(SWITCH_PROMPT\);\s*setMessage\(switchWarning\(3\)\);\s*return false;/);
  expect(apiObject).toContain("setLinks((current) => [...current, { email, keepUnsent }]);");
  expect(apiObject).toContain("if (screenFlags.get('cambio') === 'lento') await new Promise((resolve) => setTimeout(resolve, LINK_DELAY));");
});

it('a linked fixture phone has read its account, so «Guardado y avisos» shows the time as B-R2 (NUBE-174C)', () => {
  const at = fixture.match(/const FIXTURE_LAST_PULL = '([^']+)';/)?.[1];
  expect(at).toBeTruthy();
  expect(fixture).toContain('if (SELF) lastPull.set(FIXTURE_LAST_PULL);');
  const row = savingSummary({ linked: true, state: 'synced', revoked: null, pending: 0, notices: 0, conflicts: 0, lastSyncAt: at!, clock: formatShopTime });
  expect(row.label.replace(/\s/g, ' ')).toBe('Todo guardado · 10:42 a. m.');
});
