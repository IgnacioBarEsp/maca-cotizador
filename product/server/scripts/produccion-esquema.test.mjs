// Revisión de Orquestador tras fusionar main en #65 (4492f123), Major: en el primer despliegue,
// respaldo-antes-de-migrar saltaba el respaldo solo porque d1_migrations decía «todo pendiente».
// Una base con tablas y sin ese registro (un SQL de respaldo cargado antes de migrar no trae d1_migrations,
// backup-format.ts) pasaba como vacía. Ahora se mira el esquema real (sqlite_master) y debe estar vacío.
// Falla con produccion.mjs de caab3a3/4492f123.
// CX-65R4 (Codex sobre caab3a3), Major: con todas las migraciones aplicadas, «sin pendientes» devolvía 0 antes de
// evaluar el primer despliegue. Ahora el primer despliegue se evalúa antes y una base migrada no cuenta como nueva.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';
import { USER_TABLES_SQL, localMigrations, main } from './produccion.mjs';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'maca-esquema-'));
after(() => rmSync(work, { recursive: true, force: true }));
const capture = () => {
  const lines = [];
  return { lines, print: (line) => lines.push(String(line)), text: () => lines.join('\n') };
};
const ALL = localMigrations();
const pending = { status: 0, stdout: `Migrations to be applied:\n${ALL.map((n) => `│ ${n} │`).join('\n')}\n` };
const first = ['respaldo-antes-de-migrar', '--config', 'c', '--primer-despliegue', 'si'];

describe('primer despliegue: esquema real antes de saltar el respaldo', () => {
  const fake = (schema) => {
    const calls = [];
    return { calls, run: (args) => {
      calls.push(args.join(' '));
      if (args[1] === 'migrations') return pending;
      if (args[1] === 'execute') return schema;
      throw new Error('no debe leer el respaldo');
    } };
  };

  it('base con tablas y sin d1_migrations: falla sin migrar', async () => {
    const d1 = fake({ status: 0, stdout: JSON.stringify([{ results: [{ type: 'table', name: 'records' }, { type: 'index', name: 'allowlist_idx' }], success: true }]) });
    const out = capture();
    assert.equal(await main(first, { print: out.print, run: d1.run }), 1);
    assert.match(out.text(), /^FAIL primer despliegue, pero la base tiene 2 objeto\(s\) del esquema/m);
    assert.ok(d1.calls.some((c) => c.includes('d1 execute DB --remote --json --command') && c.includes('sqlite_master')));
    assert.ok(!/records|allowlist_idx/.test(out.text()), 'no imprime nombres de la base en el resumen público');
  });

  it('esquema ilegible o salida rara: falla', async () => {
    for (const schema of [{ status: 1, stderr: 'Authentication error' }, { status: 0, stdout: 'no es json' }, { status: 0, stdout: '[{}]' }, { status: 0, stdout: JSON.stringify([{ results: [], success: false }]) }]) {
      const out = capture();
      assert.equal(await main(first, { print: out.print, run: fake(schema).run }), 1);
      assert.match(out.text(), /^FAIL primer despliegue: no se pudo leer el esquema real/m);
    }
  });

  it('base vacía de verdad: pasa', async () => {
    const out = capture();
    assert.equal(await main(first, { print: out.print, run: fake({ status: 0, stdout: JSON.stringify([{ results: [], success: true }]) }).run }), 0);
    assert.match(out.text(), /^PASS respaldo antes de migrar: primer despliegue sobre una base vacía/m);
  });

  it('base con todas las migraciones aplicadas: no es un primer despliegue, falla sin leer esquema ni respaldo', async () => {
    const calls = [];
    const run = (args) => {
      calls.push(args.slice(0, 2).join(' '));
      if (args[1] === 'migrations') return { status: 0, stdout: 'No migrations to apply!' };
      throw new Error('no debe leer nada más');
    };
    const out = capture();
    assert.equal(await main(first, { print: out.print, run }), 1);
    assert.match(out.text(), /^FAIL primer despliegue, pero la base ya tiene migraciones aplicadas/m);
    assert.deepEqual(calls, ['d1 migrations']);
  });

  it('la consulta ignora lo interno de SQLite y D1, y d1_migrations', () => {
    assert.match(USER_TABLES_SQL, /sqlite_master/);
    for (const internal of ["'sqlite_'", "'_cf_'", "'d1_migrations'"]) assert.ok(USER_TABLES_SQL.includes(internal), internal);
  });

  it('en una D1 local: vacía pasa, con un SQL cargado antes de migrar falla, migrada falla como primer despliegue y pasa en uno normal', { timeout: 180_000 }, async () => {
    const persist = join(work, 'd1-local');
    const wrangler = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
    const env = { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' };
    const local = (args) => {
      const at = args.indexOf('--remote');
      const swapped = at < 0 ? args : [...args.slice(0, at), '--local', '--persist-to', persist, ...args.slice(at + 1)];
      const fixed = swapped.map((a, i) => (swapped[i - 1] === '--config' ? 'wrangler.jsonc' : a));
      return spawnSync(process.execPath, [wrangler, ...fixed], { cwd: SERVER, encoding: 'utf8', env });
    };
    const quiet = capture();
    assert.equal(await main(first, { print: quiet.print, run: local }), 0, quiet.text());
    // Como un SQL de restauración cargado en una base nueva antes de migrar: tablas con datos, sin d1_migrations.
    const loaded = local(['d1', 'execute', 'DB', '--remote', '--command', "CREATE TABLE allowlist (uid TEXT PRIMARY KEY); INSERT INTO allowlist VALUES ('cuenta-ficticia')", '--config', 'c']);
    assert.equal(loaded.status, 0, loaded.stderr);
    const out = capture();
    assert.equal(await main(first, { print: out.print, run: local }), 1, out.text());
    assert.match(out.text(), /^FAIL primer despliegue, pero la base tiene 1 objeto\(s\) del esquema/m);
    assert.equal(local(['d1', 'execute', 'DB', '--remote', '--command', 'DROP TABLE allowlist', '--config', 'c']).status, 0);
    const migrated = local(['d1', 'migrations', 'apply', 'DB', '--remote', '--config', 'c']);
    assert.equal(migrated.status, 0, migrated.stderr);
    const again = capture();
    assert.equal(await main(first, { print: again.print, run: local }), 1, again.text());
    assert.match(again.text(), /^FAIL primer despliegue, pero la base ya tiene migraciones aplicadas/m);
    const normal = capture();
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: normal.print, run: local }), 0, normal.text());
    assert.match(normal.text(), /sin migraciones pendientes/);
  });
});
