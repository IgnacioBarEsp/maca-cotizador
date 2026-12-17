// The Edge walkthroughs change the shared fixtures by replacing exact text (`fixture.replace('…', '…')`). A replace whose
// text is no longer there changes nothing, the walkthrough runs on the wrong screen and fails far from the cause (P-11:
// six walkthroughs broke on three changed lines of settings-routes.tsx). This test needs no browser: it reads every
// walkthrough and checks that each literal text it replaces or asserts is still somewhere it can find it.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { ROUTE_FILES, routeEnvironment } from './web-route-fixture.mjs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const app = join(import.meta.dirname, '..');

// The string literal that starts at `at`, without its quotes, or null when it is not a plain literal (a template with
// ${}, a regular expression, a variable).
export function literalAt(source, at) {
  const quote = source[at];
  if (quote !== "'" && quote !== '"' && quote !== '`') return null;
  let text = '';
  for (let index = at + 1; index < source.length; index += 1) {
    const char = source[index];
    if (char === quote) return text;
    if (quote === '`' && char === '$' && source[index + 1] === '{') return null;
    if (char !== '\\') {
      text += char;
      continue;
    }
    const next = source[index += 1];
    if (next === 'u') {
      text += String.fromCharCode(parseInt(source.slice(index + 1, index + 5), 16));
      index += 4;
    } else {
      text += { n: '\n', t: '\t', r: '\r', '0': '\0' }[next] ?? next;
    }
  }
  return null;
}

// Each literal given to `.replace(`, `.includes(` or `patch(file, …)`, with where it is.
export function patchedTexts(source) {
  const found = [];
  for (const match of source.matchAll(/\.(?:replace|includes)\(\s*|\bpatch\(\s*'[^']+',\s*/g)) {
    const text = literalAt(source, match.index + match[0].length);
    if (text !== null && text.length >= 8) found.push({ text, line: source.slice(0, match.index).split('\n').length });
  }
  return found;
}

async function files(folder, keep) {
  const entries = await readdir(folder, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' || entry.name.startsWith('.') ? [] : files(path, keep);
    return keep(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

test('dependencias relativas de metro y babel están en ROUTE_FILES y existen', async () => {
  const configs = ['metro.config.js', 'babel.config.js'];
  assert.ok(!ROUTE_FILES.includes('scripts'), 'ROUTE_FILES must not include scripts');
  const deps = new Set();
  for (const config of configs) {
    const source = await readFile(join(app, config), 'utf8');
    const dir = config.slice(0, config.lastIndexOf('/') + 1);
    for (const match of source.matchAll(/require\(\s*['"](\.\/[^'"]+)['"]\s*\)/g)) {
      const dep = dir + match[1].slice(2);
      deps.add(dep);
      assert.ok(ROUTE_FILES.includes(dep), `${config} requiere ${match[1]} fuera de ROUTE_FILES`);
      await readFile(join(app, dep));
    }
  }
  const missingFrom = (files) => {
    const present = new Set(files);
    return [...deps].filter((file) => !present.has(file));
  };
  assert.ok(deps.has('scripts/metro-cache-version.cjs'));
  assert.ok(deps.has('scripts/entry-art-117.cjs'));
  assert.deepEqual(missingFrom(ROUTE_FILES), []);
  const incomplete = new Set(ROUTE_FILES.filter((file) => file !== 'scripts/metro-cache-version.cjs'));
  assert.deepEqual(missingFrom(incomplete), ['scripts/metro-cache-version.cjs']);
});

test('routeEnvironment copia el entorno, elimina claves sensibles y no muta la entrada congelada', () => {
  const entries = [
    ['KEEP', 'ok'],
    ['OTRA', 'sigue'],
    ['MACA_ENTRY_ART_DIR', 'x'],
    ['maca_entry_art_dir', 'x2'],
    ['Maca_Entry_Art_Dir', 'x3'],
    ['EXPO_PUBLIC_WELCOME_WORKSHOP', 'y'],
    ['expo_public_welcome_workshop', 'y2'],
    ['ExPo_PuBlIc_WeLcOmE_WoRkShOp', 'y3'],
    ['EXPO_PUBLIC_ENTRY_WORKSHOP', 'restricted-entry'],
    ['ExPo_PuBlIc_EnTrY_WoRkShOp', 'restricted-entry-mixed'],
    ['EXPO_PUBLIC_GUEST_WORKSHOP', 'restricted-guest'],
    ['ExPo_PuBlIc_GuEsT_WoRkShOp', 'restricted-guest-mixed'],
    ['EXPO_PUBLIC_WORKSHOP_ID', 'restricted-id'],
    ['ExPo_PuBlIc_WoRkShOp_Id', 'restricted-id-mixed'],
    ['WORKSHOP_ID', 'restricted-workshop-id'],
    ['WoRkShOp_Id', 'restricted-workshop-id-mixed'],
    ['WORKSHOP_PACKAGE', 'restricted-package'],
    ['WoRkShOp_PaCkAgE', 'restricted-package-mixed'],
    ['APP_VARIANT', 'restricted-variant'],
    ['ApP_VaRiAnT', 'restricted-variant-mixed'],
  ];
  const env = Object.freeze(Object.fromEntries(entries));
  const out = routeEnvironment(env);
  assert.notEqual(out, env);
  assert.equal(out.KEEP, 'ok');
  assert.equal(out.OTRA, 'sigue');
  assert.equal(out.EXPO_NO_TELEMETRY, '1');
  assert.equal(out.EXPO_NO_DOTENV, '1');
  for (const [key] of entries.slice(2)) assert.ok(!Object.hasOwn(out, key), `debe eliminar ${key}`);
  assert.deepEqual(Object.keys(out).sort(), ['EXPO_NO_DOTENV', 'EXPO_NO_TELEMETRY', 'KEEP', 'OTRA']);
  assert.equal(env.MACA_ENTRY_ART_DIR, 'x');
  assert.equal(env.expo_public_welcome_workshop, 'y2');
  assert.equal(env.ExPo_PuBlIc_WeLcOmE_WoRkShOp, 'y3');
  assert.equal(env.ExPo_PuBlIc_EnTrY_WoRkShOp, 'restricted-entry-mixed');
  assert.equal(env.ExPo_PuBlIc_GuEsT_WoRkShOp, 'restricted-guest-mixed');
  assert.equal(env.ExPo_PuBlIc_WoRkShOp_Id, 'restricted-id-mixed');
  assert.equal(env.WoRkShOp_Id, 'restricted-workshop-id-mixed');
  assert.equal(env.WoRkShOp_PaCkAgE, 'restricted-package-mixed');
  assert.equal(env.ApP_VaRiAnT, 'restricted-variant-mixed');
});

test('lee literales con comillas, escapes y plantillas', () => {
  assert.equal(literalAt(`'a\\'b\\nc'`, 0), "a'b\nc");
  assert.equal(literalAt('`uno\ndos`', 0), 'uno\ndos');
  assert.equal(literalAt('`a${b}`', 0), null);
  assert.equal(literalAt('/x/', 0), null);
  assert.deepEqual(patchedTexts("fixture.replace(\n  'const a = 1;',\n  'b')").map(({ text }) => text), ['const a = 1;']);
});

test('cada texto que un recorrido reemplaza sigue en el código (P-11, Orquestador)', async () => {
  const walkthroughs = (await files(join(app, 'scripts'), (name) => /^test-.*\.mjs$/.test(name)));
  // What a replace can land on: the app's own code and fixtures, never another walkthrough, which may hold the same
  // text and hide that the fixture changed.
  const code = await Promise.all((await files(app, (name) => /\.(tsx?|mjs|js)$/.test(name) && !/^test-.*\.mjs$/.test(name)))
    .map((path) => readFile(path, 'utf8')));
  const missing = [];
  for (const path of walkthroughs) {
    const source = await readFile(path, 'utf8');
    if (!source.includes('scripts/fixtures/')) continue;
    const texts = patchedTexts(source);
    for (const { text, line } of texts) {
      if (code.some((file) => file.includes(text))) continue;
      // A later replace may change text an earlier one put in: then the text is written once more in the walkthrough.
      if (source.split(text).length > 2) continue;
      missing.push(`${relative(app, path)}:${line}: ${JSON.stringify(text.slice(0, 80))}`);
    }
  }
  assert.deepEqual(missing, [], 'textos que ya no existen: el reemplazo no cambiaría nada');
});
