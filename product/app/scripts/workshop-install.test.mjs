import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const configModule = require('../app.config.js');
const { applyVariant, PRODUCTION_ID, QA_ID } = configModule;

const BASE_ENV = Object.freeze({
  WORKSHOP_ID: 'taller-sintetico',
  EXPO_PUBLIC_API_URL: 'https://api.example.test',
  EXPO_PUBLIC_FIREBASE_API_KEY: 'synthetic-firebase-key-1',
});

function buildConfig() {
  return {
    name: 'MACA',
    slug: 'maca',
    icon: './assets/icon.png',
    android: {
      package: PRODUCTION_ID,
      allowBackup: false,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#FFFFFF',
      },
    },
    ios: {
      bundleIdentifier: PRODUCTION_ID,
      supportsTablet: true,
      entitlements: {
        'keychain-access-groups': ['$(AppIdentifierPrefix)com.residencia.maca.shared'],
        'aps-environment': 'production',
      },
    },
    updates: {
      enabled: true,
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
    },
  };
}

function computedIsolatedEnv({
  WORKSHOP_ID: workshopId,
  EXPO_PUBLIC_API_URL: apiOrigin,
  EXPO_PUBLIC_FIREBASE_API_KEY: firebaseApiKey,
}) {
  const digest = createHash('sha256')
    .update(JSON.stringify([workshopId, apiOrigin, firebaseApiKey]), 'utf8')
    .digest('hex');
  return {
    WORKSHOP_PACKAGE: `${PRODUCTION_ID}.w${digest.slice(0, 32)}`,
    EXPO_PUBLIC_WORKSHOP_ID: workshopId,
  };
}

function isolatedEnv(overrides = {}) {
  const merged = { ...BASE_ENV, ...overrides };
  return { ...merged, ...computedIsolatedEnv(merged), ...overrides };
}

function withProcessEnv(overrides, callback) {
  const previous = new Map();
  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    return callback();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function captureError(callback) {
  try {
    callback();
  } catch (error) {
    return error;
  }
  throw new Error('Se esperaba un error de configuración.');
}

test('conserva producción, qa y el rechazo de variantes desconocidas', () => {
  const config = buildConfig();
  assert.equal(applyVariant(config, undefined, {}), config);
  assert.equal(applyVariant(config, '', {}), config);
  assert.equal(applyVariant(config, 'produccion', {}), config);
  assert.equal(PRODUCTION_ID, 'com.residencia.maca');
  assert.equal(QA_ID, 'com.residencia.maca.qa');

  const qa = applyVariant(config, 'qa', {});
  assert.equal(qa.android.package, QA_ID);
  assert.equal(qa.ios.bundleIdentifier, QA_ID);
  assert.equal(qa.name, 'MACA pruebas');
  assert.equal(qa.icon, './assets/qa/icon.png');
  assert.equal(qa.android.adaptiveIcon.backgroundColor, '#3B3632');
  assert.equal('monochromeImage' in qa.android.adaptiveIcon, false);
  assert.throws(() => applyVariant(config, 'otra', {}), /APP_VARIANT/);
});

test('falla si WORKSHOP_ID aparece fuera de aislado', () => {
  const config = buildConfig();
  assert.throws(() => applyVariant(config, undefined, { WORKSHOP_ID: 'taller-sintetico' }), /WORKSHOP_ID/);
  assert.throws(() => applyVariant(config, '', { WORKSHOP_ID: 'taller-sintetico' }), /WORKSHOP_ID/);
  assert.throws(() => applyVariant(config, 'produccion', { WORKSHOP_ID: 'taller-sintetico' }), /WORKSHOP_ID/);
  assert.throws(() => applyVariant(config, 'qa', { WORKSHOP_ID: 'taller-sintetico' }), /WORKSHOP_ID/);
});

test('falla si WORKSHOP_PACKAGE o EXPO_PUBLIC_WORKSHOP_ID aparecen fuera de aislado', () => {
  const config = buildConfig();
  const expectedEnv = isolatedEnv();
  for (const variant of [undefined, '', 'produccion', 'qa']) {
    assert.throws(
      () => applyVariant(config, variant, { WORKSHOP_PACKAGE: expectedEnv.WORKSHOP_PACKAGE }),
      /WORKSHOP_PACKAGE/,
    );
    assert.throws(
      () => applyVariant(config, variant, { EXPO_PUBLIC_WORKSHOP_ID: expectedEnv.EXPO_PUBLIC_WORKSHOP_ID }),
      /EXPO_PUBLIC_WORKSHOP_ID/,
    );
  }
});

test('aislado es determinista y calcula un id válido distinto de producción y qa', () => {
  const first = applyVariant(buildConfig(), 'aislado', isolatedEnv());
  const second = applyVariant(buildConfig(), 'aislado', isolatedEnv());
  assert.deepEqual(first, second);
  assert.equal(first.android.package, first.ios.bundleIdentifier);
  assert.match(first.android.package, /^com\.residencia\.maca\.w[0-9a-f]{32}$/);
  assert.notEqual(first.android.package, PRODUCTION_ID);
  assert.notEqual(first.android.package, QA_ID);
});

test('cada componente de la identidad cambia el id', () => {
  const ids = [
    applyVariant(buildConfig(), 'aislado', isolatedEnv()).android.package,
    applyVariant(buildConfig(), 'aislado', isolatedEnv({ WORKSHOP_ID: 'taller-sintetico-dos' })).android.package,
    applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_API_URL: 'https://api-dos.example.test' })).android.package,
    applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_FIREBASE_API_KEY: 'synthetic-firebase-key-2' })).android.package,
  ];
  assert.equal(new Set(ids).size, ids.length);
});

test('rechaza componentes válidos cruzados que no coinciden con el paquete fijado', () => {
  const fixedPackage = isolatedEnv().WORKSHOP_PACKAGE;
  const crossed = [
    { WORKSHOP_ID: 'taller-sintetico-dos' },
    { EXPO_PUBLIC_API_URL: 'https://api-dos.example.test' },
    { EXPO_PUBLIC_FIREBASE_API_KEY: 'synthetic-firebase-key-2' },
  ];
  for (const overrides of crossed) {
    const env = isolatedEnv({ ...overrides, WORKSHOP_PACKAGE: fixedPackage });
    const error = captureError(() => applyVariant(buildConfig(), 'aislado', env));
    assert.match(error.message, /WORKSHOP_PACKAGE/);
  }
});

test('rechaza WORKSHOP_PACKAGE ausente en aislado', () => {
  const error = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ WORKSHOP_PACKAGE: undefined })));
  assert.match(error.message, /WORKSHOP_PACKAGE/);
});

test('rechaza EXPO_PUBLIC_WORKSHOP_ID distinto de WORKSHOP_ID', () => {
  const env = isolatedEnv({ EXPO_PUBLIC_WORKSHOP_ID: 'taller-sintetico-dos' });
  const error = captureError(() => applyVariant(buildConfig(), 'aislado', env));
  assert.match(error.message, /EXPO_PUBLIC_WORKSHOP_ID/);
});

test('aislado no cambia lo visible y desactiva backup, OTA y keychain compartido', () => {
  const config = buildConfig();
  const result = applyVariant(config, 'aislado', isolatedEnv());
  assert.equal(result.name, config.name);
  assert.equal(result.icon, config.icon);
  assert.deepEqual(result.android.adaptiveIcon, config.android.adaptiveIcon);
  assert.equal(result.android.allowBackup, false);
  assert.equal(result.updates.enabled, false);
  assert.equal(result.updates.checkAutomatically, 'ON_LOAD');
  assert.equal('keychain-access-groups' in result.ios.entitlements, false);
  assert.equal(result.ios.entitlements['aps-environment'], 'production');
  assert.equal(config.android.package, PRODUCTION_ID);
  assert.equal(config.ios.bundleIdentifier, PRODUCTION_ID);
});

test('rechaza auto-backup habilitado en aislado', () => {
  const config = buildConfig();
  config.android.allowBackup = true;
  assert.throws(() => applyVariant(config, 'aislado', isolatedEnv()), /allowBackup/);
});

test('rechaza WORKSHOP_ID inválidos o ausentes sin reflejar el valor', () => {
  const values = [undefined, '', '-inicio', 'Mayusculas', 'con espacio', 'con_guion_bajo', 'a'.repeat(65), 'taller?x'];
  for (const value of values) {
    const error = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ WORKSHOP_ID: value })));
    assert.match(error.message, /WORKSHOP_ID/);
    if (typeof value === 'string' && value.length > 0) {
      assert.equal(error.message.includes(value), false);
    }
  }
});

test('rechaza URLs que no son un origen https canónico', () => {
  const values = [
    undefined,
    '',
    'http://api.example.test',
    'https://api.example.test/',
    'https://api.example.test/api',
    'https://api.example.test?x=1',
    'https://api.example.test#x',
    'https://user:pass@api.example.test',
    'https://api.example.test:443',
    'https://API.example.test',
    'https://api.example.test ',
    ' https://api.example.test',
    'https://localhost',
    'https://127.0.0.1',
    'https://api.example.test.',
    'https://-api.example.test',
  ];
  for (const value of values) {
    const error = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_API_URL: value })));
    assert.match(error.message, /EXPO_PUBLIC_API_URL/);
    if (typeof value === 'string' && value.length > 0) {
      assert.equal(error.message.includes(value), false);
    }
  }
});

test('rechaza EXPO_PUBLIC_FIREBASE_API_KEY vacío o ausente', () => {
  for (const value of [undefined, '', '   ', '\t\n']) {
    const error = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_FIREBASE_API_KEY: value })));
    assert.match(error.message, /EXPO_PUBLIC_FIREBASE_API_KEY/);
  }
});

test('rechaza EXPO_PUBLIC_FIREBASE_API_KEY con espacios en cualquier posición', () => {
  const values = [
    ' synthetic-firebase-key-1',
    'synthetic-firebase-key-1 ',
    'synthetic firebase-key-1',
  ];
  for (const value of values) {
    const error = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_FIREBASE_API_KEY: value })));
    assert.match(error.message, /EXPO_PUBLIC_FIREBASE_API_KEY/);
    assert.equal(error.message.includes(value), false);
  }
});

test('los errores no exponen valores sensibles', () => {
  const workshopSecret = 'INVALID_WORKSHOP_SECRET';
  const urlSecret = 'https://usuario:clave-sintetica@api.example.test';
  const workshopError = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ WORKSHOP_ID: workshopSecret })));
  assert.equal(workshopError.message.includes(workshopSecret), false);
  const urlError = captureError(() => applyVariant(buildConfig(), 'aislado', isolatedEnv({ EXPO_PUBLIC_API_URL: urlSecret })));
  assert.equal(urlError.message.includes(urlSecret), false);
  assert.equal(urlError.message.includes('clave-sintetica'), false);
});

test('la configuración dinámica real toma APP_VARIANT=aislado y respeta los valores de entorno', () => {
  const expectedEnv = isolatedEnv();
  const direct = applyVariant(buildConfig(), 'aislado', expectedEnv);
  const actual = withProcessEnv(
    {
      APP_VARIANT: 'aislado',
      WORKSHOP_ID: BASE_ENV.WORKSHOP_ID,
      WORKSHOP_PACKAGE: expectedEnv.WORKSHOP_PACKAGE,
      EXPO_PUBLIC_WORKSHOP_ID: expectedEnv.EXPO_PUBLIC_WORKSHOP_ID,
      EXPO_PUBLIC_API_URL: BASE_ENV.EXPO_PUBLIC_API_URL,
      EXPO_PUBLIC_FIREBASE_API_KEY: BASE_ENV.EXPO_PUBLIC_FIREBASE_API_KEY,
    },
    () => configModule({ config: buildConfig() }),
  );
  assert.equal(actual.android.package, direct.android.package);
  assert.equal(actual.ios.bundleIdentifier, direct.ios.bundleIdentifier);
});

test('la configuración dinámica real conserva producción por defecto', () => {
  const config = buildConfig();
  const actual = withProcessEnv(
    { APP_VARIANT: undefined, WORKSHOP_ID: undefined, WORKSHOP_PACKAGE: undefined, EXPO_PUBLIC_WORKSHOP_ID: undefined },
    () => configModule({ config }),
  );
  assert.equal(actual, config);
});
