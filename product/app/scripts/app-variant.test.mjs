import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const appConfig = require('../app.config.js');
const base = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const asset = (path) => new URL(`../${path.replace(/^\.\//, '')}`, import.meta.url);

test('sin APP_VARIANT y con produccion la configuración es la de app.json', () => {
  for (const variant of [undefined, '', 'produccion']) {
    assert.deepEqual(appConfig.applyVariant(structuredClone(base), variant), base);
  }
  assert.equal(base.android.package, appConfig.PRODUCTION_ID);
  assert.equal(base.ios.bundleIdentifier, appConfig.PRODUCTION_ID);
});

test('qa cambia paquete, nombre e ícono y nada más', () => {
  const qa = appConfig.applyVariant(structuredClone(base), 'qa');
  assert.equal(qa.android.package, 'com.residencia.maca.qa');
  assert.equal(qa.ios.bundleIdentifier, 'com.residencia.maca.qa');
  assert.equal(qa.name, 'MACA pruebas');
  assert.notEqual(qa.icon, base.icon);
  assert.notEqual(qa.android.adaptiveIcon.backgroundImage, base.android.adaptiveIcon.backgroundImage);
  assert.equal(qa.android.adaptiveIcon.monochromeImage, undefined);
  assert.equal(qa.android.adaptiveIcon.foregroundImage, base.android.adaptiveIcon.foregroundImage);
  for (const path of [qa.icon, qa.android.adaptiveIcon.backgroundImage]) assert.ok(existsSync(asset(path)), path);
  // Lo demás (versión, slug, permisos, complementos y web) es igual a producción.
  for (const key of ['version', 'slug', 'plugins', 'web', 'orientation', 'userInterfaceStyle']) assert.deepEqual(qa[key], base[key], key);
  assert.deepEqual(qa.android.permissions, base.android.permissions);
  assert.equal(qa.android.allowBackup, false);
  // app.json no cambia.
  assert.equal(base.android.package, 'com.residencia.maca');
});

test('un valor desconocido de APP_VARIANT se rechaza', () => {
  for (const variant of ['QA', 'prod', 'pruebas', 'qa ']) {
    assert.throws(() => appConfig.applyVariant(structuredClone(base), variant), /APP_VARIANT debe ser produccion o qa/);
  }
});

test('si app.json pierde el paquete de producción se rechaza', () => {
  const broken = structuredClone(base);
  broken.android.package = 'com.residencia.maca.qa';
  assert.throws(() => appConfig.applyVariant(broken, 'qa'), /debe conservar com\.residencia\.maca/);
});

test('el módulo lee APP_VARIANT del entorno', () => {
  const previous = process.env.APP_VARIANT;
  try {
    process.env.APP_VARIANT = 'qa';
    assert.equal(appConfig({ config: structuredClone(base) }).android.package, 'com.residencia.maca.qa');
    delete process.env.APP_VARIANT;
    assert.equal(appConfig({ config: structuredClone(base) }).android.package, 'com.residencia.maca');
  } finally {
    if (previous === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = previous;
  }
});
