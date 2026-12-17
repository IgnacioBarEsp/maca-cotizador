import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import entryArt from './entry-art-117.cjs';

const { readEntryArt, entryArtPlugin } = entryArt;

const WS = 'wk117';
const PHOTO_BYTES = 539392;
const FLOWER_BYTES = 32007;
const SECRET = 'maca-entry-art-117-secreto';

const baseEnv = (dir, overrides = {}) => ({
  MACA_ENTRY_ART_DIR: dir,
  APP_VARIANT: 'aislado',
  WORKSHOP_ID: WS,
  EXPO_PUBLIC_WORKSHOP_ID: WS,
  EXPO_PUBLIC_ENTRY_WORKSHOP: WS,
  EXPO_PUBLIC_WELCOME_WORKSHOP: WS,
  ...overrides,
});

async function makeTemp(t) {
  const dir = await mkdtemp(path.join(tmpdir(), `maca-entry-art-117-${SECRET}-`));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function assertGenericError(fn, dir, extraForbidden = []) {
  const names = ['log', 'info', 'warn', 'error', 'debug'];
  const saved = {};
  const logged = [];
  for (const name of names) {
    saved[name] = console[name];
    console[name] = (...args) => logged.push(args.map(String).join(' '));
  }
  let err;
  try {
    fn();
  } catch (caught) {
    err = caught;
  } finally {
    for (const name of names) console[name] = saved[name];
  }
  assert.ok(err instanceof Error, 'debe lanzar un Error');
  assert.equal(typeof err.message, 'string');
  assert.ok(err.message.trim().length > 0, 'mensaje no vacío');
  assert.match(
    err.message,
    /error|fallo|inválid|válid|configur|entrada|arte|recurso|carga|no se pudo|no permitid/i,
  );
  assert.equal(logged.length, 0, 'no debe registrar salida');
  const forbidden = [
    dir,
    path.dirname(dir),
    path.basename(dir),
    SECRET,
    'photo.webp',
    'flower.svg',
    'MACA_ENTRY_ART_DIR',
    'WORKSHOP_ID',
    'EXPO_PUBLIC_',
    WS,
    ...extraForbidden,
  ];
  for (const value of forbidden) {
    if (value === undefined || value === '') continue;
    assert.ok(!err.message.includes(String(value)), `el mensaje no debe incluir ${value}`);
  }
  return err;
}

test('entryArtPlugin es función', () => {
  assert.equal(typeof entryArtPlugin, 'function');
});

test('deshabilitado: ambos selectores undefined devuelve null', () => {
  assert.equal(readEntryArt({}), null);
  assert.equal(
    readEntryArt({
      MACA_ENTRY_ART_DIR: undefined,
      EXPO_PUBLIC_WELCOME_WORKSHOP: undefined,
    }),
    null,
  );
  assert.equal(readEntryArt({ APP_VARIANT: 'otro', WORKSHOP_ID: 'X!' }), null);
});

test('configuración parcial o selector faltante: error genérico', async (t) => {
  const dir = await makeTemp(t);
  const keys = [
    'MACA_ENTRY_ART_DIR',
    'EXPO_PUBLIC_WELCOME_WORKSHOP',
    'APP_VARIANT',
    'WORKSHOP_ID',
    'EXPO_PUBLIC_WORKSHOP_ID',
    'EXPO_PUBLIC_ENTRY_WORKSHOP',
  ];
  for (const key of keys) {
    const env = baseEnv(dir);
    delete env[key];
    assertGenericError(() => readEntryArt(env), dir, [key]);
  }
});

test('configuración no coincidente o inválida: error genérico', async (t) => {
  const dir = await makeTemp(t);
  const cases = [
    ['MACA_ENTRY_ART_DIR', 'relative-entry-art'],
    ['APP_VARIANT', 'desarrollo'],
    ['WORKSHOP_ID', 'Taller_117'],
    ['WORKSHOP_ID', '-invalido'],
    ['WORKSHOP_ID', 'a'.repeat(65)],
    ['EXPO_PUBLIC_WORKSHOP_ID', 'otro-taller'],
    ['EXPO_PUBLIC_ENTRY_WORKSHOP', 'otro-taller'],
    ['EXPO_PUBLIC_WELCOME_WORKSHOP', 'otro-taller'],
  ];
  for (const [key, value] of cases) {
    assertGenericError(() => readEntryArt(baseEnv(dir, { [key]: value })), dir, [value]);
  }
  const invalidId = 'Mayus_1';
  assertGenericError(
    () =>
      readEntryArt(
        baseEnv(dir, {
          WORKSHOP_ID: invalidId,
          EXPO_PUBLIC_WORKSHOP_ID: invalidId,
          EXPO_PUBLIC_ENTRY_WORKSHOP: invalidId,
          EXPO_PUBLIC_WELCOME_WORKSHOP: invalidId,
        }),
      ),
    dir,
    [invalidId],
  );
});

test('archivos faltantes: error genérico sin ruta', async (t) => {
  const dir = await makeTemp(t);
  assertGenericError(() => readEntryArt(baseEnv(dir)), dir);
});

test('longitud incorrecta: error genérico sin ruta', async (t) => {
  const dir = await makeTemp(t);
  await writeFile(path.join(dir, 'photo.webp'), Buffer.alloc(PHOTO_BYTES - 1, 0x41));
  await writeFile(path.join(dir, 'flower.svg'), Buffer.alloc(FLOWER_BYTES, 0x42));
  assertGenericError(() => readEntryArt(baseEnv(dir)), dir);
});

test('selección inválida falla antes de acceder a archivos', (t) => {
  const dir = path.resolve('maca-entry-art-117-synthetic');
  const lstat = t.mock.method(fs, 'lstatSync', () => {
    throw new Error('acceso sintético a archivos');
  });

  assert.throws(() =>
    readEntryArt(baseEnv(dir, { EXPO_PUBLIC_ENTRY_WORKSHOP: 'otro-taller' })),
  );
  assert.equal(lstat.mock.callCount(), 0);

  assert.throws(() =>
    readEntryArt(baseEnv(dir, { EXPO_PUBLIC_WELCOME_WORKSHOP: 'otro-taller' })),
  );
  assert.equal(lstat.mock.callCount(), 0);
});

test('longitud correcta y digest sintético inválido: error genérico', async (t) => {
  const dir = await makeTemp(t);
  await writeFile(path.join(dir, 'photo.webp'), Buffer.alloc(PHOTO_BYTES, 0xa5));
  await writeFile(path.join(dir, 'flower.svg'), Buffer.alloc(FLOWER_BYTES, 0x5a));
  assertGenericError(() => readEntryArt(baseEnv(dir)), dir);
});

test('no revela rutas ni valores secretos en el error', async (t) => {
  const dir = await makeTemp(t);
  const leakedValue = 'valor-que-no-debe-salir';
  assertGenericError(
    () => readEntryArt(baseEnv(dir, { APP_VARIANT: leakedValue })),
    dir,
    [leakedValue],
  );
});
