// Pruebas del script de respaldo en Node 24, con una copia ficticia armada con el mismo formato del Worker.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import {
  BACKUP_FORMAT,
  chunkKey,
  encodePayload,
  encryptChunk,
  importPublicKey,
  keyThumbprint,
  manifestKey,
  parseManifest,
  sha256Hex,
} from '../src/backup-format.ts';
import { afterTimeTravel, download, generateKeys, keyPath, main, options, restore } from './respaldo.mjs';

const work = mkdtempSync(join(tmpdir(), 'respaldo-maca-'));
after(() => rmSync(work, { recursive: true, force: true }));

let counter = 0;
const fresh = (name) => join(work, `${++counter}-${name}`);

const ROWS = {
  meta: [{ key: 'epoch', value: 'e'.repeat(32) }, { key: 'restored_at_seq', value: '0' }],
  records: [
    { entity: 'client', id: 'cli-1', revision: 1, last_op_id: null, updated_by: '1', seq: 2, created_seq: 2, deleted_at: null, fields: '{"name":"Clienta O\'Ficticia"}' },
    { entity: 'material', id: 'mat-1', revision: 1, last_op_id: null, updated_by: '1', seq: 3, created_seq: 3, deleted_at: null, fields: '{"name":"Rosa ficticia"}' },
  ],
};

/** Builds a downloaded backup folder as the Worker and the download command would leave it. */
async function fakeBackup(publicJwk, id = '2026-12-08') {
  const folder = fresh('copia');
  const publicKey = await importPublicKey(publicJwk);
  const tables = [];
  for (const [name, rows] of Object.entries(ROWS)) {
    const key = chunkKey(id, name, 0);
    const envelope = await encryptChunk(publicKey, key, encodePayload({ table: name, rows }));
    mkdirSync(dirname(keyPath(folder, key)), { recursive: true });
    writeFileSync(keyPath(folder, key), envelope);
    tables.push({ name, rows: rows.length, chunks: [{ key, rows: rows.length, sha256: await sha256Hex(envelope) }] });
  }
  const manifest = { format: BACKUP_FORMAT, id, createdAt: '2026-12-08T09:00:00.000Z', epoch: 'e'.repeat(32), cutSeq: 3, keyThumbprint: await keyThumbprint(publicJwk), tables };
  writeFileSync(keyPath(folder, manifestKey(id)), JSON.stringify(manifest));
  const erasure = keyPath(folder, 'erasure/2026-12-08-op:1');
  mkdirSync(dirname(erasure), { recursive: true });
  writeFileSync(erasure, JSON.stringify({ entity: 'client', id: 'cli-1', at: '2026-12-08T12:00:00.000Z' }));
  return folder;
}

const keys = await generateKeys({ privada: fresh('privada.jwk') });
const other = await generateKeys({ privada: fresh('otra.jwk') });

describe('respaldo.mjs', () => {
  it('genera un par de llaves sin sobrescribir la privada', async () => {
    const publicJwk = JSON.parse(keys.publicJwk);
    assert.equal(publicJwk.kty, 'RSA');
    assert.equal(publicJwk.d, undefined);
    assert.ok(JSON.parse(readFileSync(keys.privatePath, 'utf8')).d);
    await assert.rejects(generateKeys({ privada: keys.privatePath }), /EEXIST/);
  });

  it('arma el SQL de restauración con la guarda, las filas, el borrado y la época nueva', async () => {
    const folder = await fakeBackup(keys.publicJwk);
    const salida = fresh('restauracion.sql');
    const result = await restore({ carpeta: folder, id: '2026-12-08', llave: keys.privatePath, salida });
    const sql = readFileSync(salida, 'utf8');
    assert.match(sql.split(';\n')[0], /^INSERT INTO abort_guard/);
    assert.match(sql, /INSERT INTO records \(.*\) VALUES \('client', 'cli-1'/);
    assert.match(sql, /'\{"name":"Clienta O''Ficticia"\}'/);
    assert.match(sql, /UPDATE records SET deleted_at = '2026-12-08T12:00:00.000Z', fields = '\{\}', .*seq = \(SELECT MAX\(seq\) FROM change_log\)/);
    assert.ok(!sql.includes('last_insert_rowid'));
    assert.match(sql, new RegExp(`'epoch', '${result.epoch}'`));
    assert.match(sql, /'restored_at_seq', '3'/);
    assert.equal(result.erasures, 1);
    assert.deepEqual(result.rows, { meta: 2, records: 2 });
    await assert.rejects(restore({ carpeta: folder, id: '2026-12-08', llave: keys.privatePath, salida }), /EEXIST/);
  });

  it('rechaza otra llave, un trozo alterado, un trozo faltante y una copia sin manifiesto', async () => {
    const folder = await fakeBackup(keys.publicJwk);
    await assert.rejects(restore({ carpeta: folder, id: '2026-12-08', llave: other.privatePath, salida: fresh('a.sql') }), /llave_distinta/);

    const chunk = keyPath(folder, chunkKey('2026-12-08', 'records', 0));
    const bytes = readFileSync(chunk);
    bytes[bytes.length - 1] ^= 1;
    writeFileSync(chunk, bytes);
    await assert.rejects(restore({ carpeta: folder, id: '2026-12-08', llave: keys.privatePath, salida: fresh('b.sql') }), /huella_distinta/);

    rmSync(chunk);
    await assert.rejects(restore({ carpeta: folder, id: '2026-12-08', llave: keys.privatePath, salida: fresh('c.sql') }), /falta_trozo/);
    await assert.rejects(restore({ carpeta: folder, id: '2026-12-09', llave: keys.privatePath, salida: fresh('d.sql') }), /sin_manifiesto/);
  });

  it('descarga la copia y el registro de borrados con wrangler', async () => {
    const source = await fakeBackup(keys.publicJwk);
    const stored = new Map([
      [manifestKey('2026-12-08'), readFileSync(keyPath(source, manifestKey('2026-12-08')))],
      [chunkKey('2026-12-08', 'meta', 0), readFileSync(keyPath(source, chunkKey('2026-12-08', 'meta', 0)))],
      [chunkKey('2026-12-08', 'records', 0), readFileSync(keyPath(source, chunkKey('2026-12-08', 'records', 0)))],
      ['erasure/2026-12-08-op:1', readFileSync(keyPath(source, 'erasure/2026-12-08-op:1'))],
    ]);
    const calls = [];
    const run = (args) => {
      calls.push(args);
      if (args[2] === 'list') {
        const prefix = args[args.indexOf('--prefix') + 1];
        return Buffer.from(`banner\n${JSON.stringify([...stored.keys()].filter((key) => key.startsWith(prefix)).map((name) => ({ name })))}`);
      }
      return stored.get(args[3]);
    };
    const folder = fresh('descarga');
    assert.deepEqual(download({ config: 'wrangler.deploy.jsonc', id: '2026-12-08', carpeta: folder }, run), { folder, files: 4 });
    assert.ok(calls.every((args) => args.includes('--remote')));
    const result = await restore({ carpeta: folder, id: '2026-12-08', llave: keys.privatePath, salida: fresh('e.sql') });
    assert.equal(result.erasures, 1);
  });

  it('descarga solo el registro de borrados y arma el SQL posterior a Time Travel', async () => {
    const source = await fakeBackup(keys.publicJwk);
    const erasure = readFileSync(keyPath(source, 'erasure/2026-12-08-op:1'));
    const run = (args) => (args[2] === 'list' ? Buffer.from(JSON.stringify([{ name: 'erasure/2026-12-08-op:1' }])) : erasure);
    const folder = fresh('borrados');
    assert.deepEqual(download({ config: 'wrangler.deploy.jsonc', carpeta: folder }, run), { folder, files: 1 });
    const salida = fresh('tras.sql');
    const result = afterTimeTravel({ carpeta: folder, salida });
    const statements = readFileSync(salida, 'utf8').split(';\n');
    assert.match(statements[0], /'restored_at_seq', CAST\(COALESCE\(MAX\(seq\), 0\) AS TEXT\) FROM change_log/);
    assert.match(statements[2], /UPDATE records SET deleted_at = '2026-12-08T12:00:00.000Z'/);
    assert.match(statements[3], new RegExp(`'epoch', '${result.epoch}'`));
    assert.equal(result.erasures, 1);
  });

  it('rechaza un manifiesto con un corte que no es un conteo o un trozo de otra copia', async () => {
    const folder = await fakeBackup(keys.publicJwk);
    const good = JSON.parse(readFileSync(keyPath(folder, manifestKey('2026-12-08')), 'utf8'));
    assert.equal(parseManifest(JSON.stringify(good)).cutSeq, 3);
    const first = good.tables[0];
    const broken = [
      { ...good, cutSeq: undefined },
      { ...good, cutSeq: -1 },
      { ...good, epoch: 'otra' },
      { ...good, tables: [{ ...first, chunks: [{ ...first.chunks[0], key: chunkKey('2026-12-07', first.name, 0) }] }] },
      { ...good, tables: [{ ...first, rows: first.rows + 1 }] },
      { ...good, tables: [first, first] },
    ];
    for (const manifest of broken) assert.throws(() => parseManifest(JSON.stringify(manifest)), /manifiesto_invalido/);
    assert.throws(() => parseManifest('{'), /manifiesto_invalido/);
  });

  it('valida las opciones y nunca imprime filas', async () => {
    assert.throws(() => options(['--id']), /opcion_invalida/);
    assert.throws(() => download({ config: 'x', id: '08-12-2026', carpeta: 'y' }, () => Buffer.from('[]')), /id_invalido/);
    const folder = await fakeBackup(keys.publicJwk);
    const printed = [];
    await main(['restaurar', '--carpeta', folder, '--id', '2026-12-08', '--llave', keys.privatePath, '--salida', fresh('f.sql')], (line) => printed.push(line));
    assert.ok(!printed.join('\n').includes('Ficticia'));
    assert.ok(printed.some((line) => line.includes('bórralo')));
    await assert.rejects(main(['borrar']), /orden_desconocida/);
  });
});
