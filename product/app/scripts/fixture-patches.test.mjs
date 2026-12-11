// The Edge walkthroughs change the shared fixtures by replacing exact text (`fixture.replace('…', '…')`). A replace whose
// text is no longer there changes nothing, the walkthrough runs on the wrong screen and fails far from the cause (P-11:
// six walkthroughs broke on three changed lines of settings-routes.tsx). This test needs no browser: it reads every
// walkthrough and checks that each literal text it replaces or asserts is still somewhere it can find it.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const app = join(import.meta.dirname, '..');
// Replaces already dead on main, kept visible here until their walkthrough is fixed. Nothing else may join this list.
// test-list-filters.mjs looks for «  now: …» with two spaces; the fixture writes «store, newId, now: …» on one line
// since #249 (e357d5de), so its clock never ticks. Its owner decides whether it should.
const KNOWN_DEAD = new Set(["scripts/test-list-filters.mjs:  now: () => '2026-11-30T00:00:00Z',"]);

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
      if (KNOWN_DEAD.has(`${relative(app, path)}:${text}`)) continue;
      missing.push(`${relative(app, path)}:${line}: ${JSON.stringify(text.slice(0, 80))}`);
    }
  }
  assert.deepEqual(missing, [], 'textos que ya no existen: el reemplazo no cambiaría nada');
});
