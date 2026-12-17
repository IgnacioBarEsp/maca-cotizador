import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import helper from './metro-cache-version.cjs';
import { createRequire } from 'node:module';

const { workshopCacheVersion } = helper;
const digestOf = value => value.slice(value.lastIndexOf(':') + 1);
const expected = (prefix, pairs) => prefix + ':' + createHash('sha256').update(JSON.stringify(pairs)).digest('hex');

test('order and JS ordinal sort', () => {
  const base = {
    EXPO_PUBLIC_a: 'lower-a',
    EXPO_PUBLIC_Z: 'upper-z',
    EXPO_PUBLIC_A: 'upper-a',
    WORKSHOP_PACKAGE: 'pkg',
    WORKSHOP_ID: 'id',
    APP_VARIANT: 'variant',
  };
  const reordered = {
    APP_VARIANT: 'variant',
    WORKSHOP_ID: 'id',
    WORKSHOP_PACKAGE: 'pkg',
    EXPO_PUBLIC_A: 'upper-a',
    EXPO_PUBLIC_Z: 'upper-z',
    EXPO_PUBLIC_a: 'lower-a',
  };
  const pairs = [
    ['APP_VARIANT', 'variant'],
    ['EXPO_PUBLIC_A', 'upper-a'],
    ['EXPO_PUBLIC_Z', 'upper-z'],
    ['EXPO_PUBLIC_a', 'lower-a'],
    ['WORKSHOP_ID', 'id'],
    ['WORKSHOP_PACKAGE', 'pkg'],
  ];
  assert.equal(workshopCacheVersion('ord', base, 'linux'), expected('ord', pairs));
  assert.equal(workshopCacheVersion('ord', reordered, 'linux'), expected('ord', pairs));
});

test('private, inherited and non-enumerable keys excluded', () => {
  const proto = {
    EXPO_PUBLIC_INHERITED: 'inherited',
    APP_VARIANT: 'inherited-variant',
    WORKSHOP_ID: 'inherited-id',
  };
  const env = Object.create(proto);
  env.EXPO_PUBLIC_OWN = 'own';
  env.APP_VARIANT = 'own-variant';
  env.WORKSHOP_PACKAGE = 'own-package';
  env.SECRET_TOKEN = 'secret';
  env.MY_EXPO_PUBLIC_X = 'not-prefix';
  env.expo_public_lower = 'wrong-case';
  env.WORKSHOP_ID_EXTRA = 'not-exact';
  env.APP_VARIANT_EXTRA = 'not-exact';
  Object.defineProperty(env, 'EXPO_PUBLIC_HIDDEN', { value: 'hidden', enumerable: false });
  const clean = {
    EXPO_PUBLIC_OWN: 'own',
    APP_VARIANT: 'own-variant',
    WORKSHOP_PACKAGE: 'own-package',
  };
  assert.equal(workshopCacheVersion('priv', env, 'linux'), workshopCacheVersion('priv', clean, 'linux'));
});

test('undefined ignored; empty and falsy preserved', () => {
  const base = { APP_VARIANT: 'v' };
  const withUndefined = {
    APP_VARIANT: 'v',
    EXPO_PUBLIC_API_URL: undefined,
    WORKSHOP_ID: undefined,
    WORKSHOP_PACKAGE: undefined,
  };
  assert.equal(workshopCacheVersion('e', withUndefined), workshopCacheVersion('e', base));
  assert.notEqual(workshopCacheVersion('e', { ...base, EXPO_PUBLIC_API_URL: '' }), workshopCacheVersion('e', base));
  assert.notEqual(workshopCacheVersion('e', { ...base, WORKSHOP_ID: '' }), workshopCacheVersion('e', base));
  assert.notEqual(workshopCacheVersion('e', { ...base, WORKSHOP_PACKAGE: '' }), workshopCacheVersion('e', base));
  assert.notEqual(
    workshopCacheVersion('e', { ...base, EXPO_PUBLIC_API_URL: '' }),
    workshopCacheVersion('e', { ...base, EXPO_PUBLIC_API_URL: undefined })
  );
  assert.notEqual(workshopCacheVersion('e', { ...base, EXPO_PUBLIC_FLAG: false }), workshopCacheVersion('e', base));
  assert.notEqual(workshopCacheVersion('e', { ...base, EXPO_PUBLIC_ZERO: 0 }), workshopCacheVersion('e', base));
  assert.notEqual(workshopCacheVersion('e', { ...base, EXPO_PUBLIC_NULL: null }), workshopCacheVersion('e', base));
  assert.notEqual(
    workshopCacheVersion('e', { ...base, EXPO_PUBLIC_API_URL: null }),
    workshopCacheVersion('e', { ...base, EXPO_PUBLIC_API_URL: '' })
  );
});

test('prefix retention without affecting digest', () => {
  const env = { EXPO_PUBLIC_API_URL: 'synthetic-url', APP_VARIANT: 'synthetic-variant' };
  const one = workshopCacheVersion('one', env);
  const two = workshopCacheVersion('two', env);
  const colon = workshopCacheVersion('a:b', env);
  assert.match(one, /^one:[0-9a-f]{64}$/);
  assert.match(two, /^two:[0-9a-f]{64}$/);
  assert.match(colon, /^a:b:[0-9a-f]{64}$/);
  assert.equal(digestOf(one), digestOf(two));
  assert.equal(digestOf(one), digestOf(colon));
  assert.notEqual(one, two);
});

test('no raw input exposed', () => {
  const env = {
    EXPO_PUBLIC_API_URL: 'raw-secret-url-value',
    EXPO_PUBLIC_FIREBASE_API_KEY: 'raw-secret-firebase-value',
    APP_VARIANT: 'raw-secret-variant-value',
    WORKSHOP_ID: 'raw-secret-id-value',
    WORKSHOP_PACKAGE: 'raw-secret-package-value',
  };
  const out = workshopCacheVersion('safe', env);
  assert.match(out, /^safe:[0-9a-f]{64}$/);
  for (const key of Object.keys(env)) assert.ok(!out.includes(key));
  for (const value of Object.values(env)) assert.ok(!out.includes(value));
});

test('matrix exact digest and key sensitivity', () => {
  const matrix = {
    EXPO_PUBLIC_API_URL: 'https://api.synthetic.invalid/v1',
    EXPO_PUBLIC_FIREBASE_API_KEY: 'synthetic-firebase-key-001',
    EXPO_PUBLIC_WORKSHOP_ID: 'synthetic-workshop-public-001',
    EXPO_PUBLIC_GUEST_WORKSHOP: 'synthetic-guest-001',
    EXPO_PUBLIC_ENTRY_WORKSHOP: 'synthetic-entry-001',
    EXPO_PUBLIC_FUTURE_SIGNAL: 'synthetic-future-001',
    APP_VARIANT: 'synthetic-variant',
    WORKSHOP_PACKAGE: 'synthetic-package',
    WORKSHOP_ID: 'synthetic-workshop-001',
  };
  const pairs = [
    ['APP_VARIANT', matrix.APP_VARIANT],
    ['EXPO_PUBLIC_API_URL', matrix.EXPO_PUBLIC_API_URL],
    ['EXPO_PUBLIC_ENTRY_WORKSHOP', matrix.EXPO_PUBLIC_ENTRY_WORKSHOP],
    ['EXPO_PUBLIC_FIREBASE_API_KEY', matrix.EXPO_PUBLIC_FIREBASE_API_KEY],
    ['EXPO_PUBLIC_FUTURE_SIGNAL', matrix.EXPO_PUBLIC_FUTURE_SIGNAL],
    ['EXPO_PUBLIC_GUEST_WORKSHOP', matrix.EXPO_PUBLIC_GUEST_WORKSHOP],
    ['EXPO_PUBLIC_WORKSHOP_ID', matrix.EXPO_PUBLIC_WORKSHOP_ID],
    ['WORKSHOP_ID', matrix.WORKSHOP_ID],
    ['WORKSHOP_PACKAGE', matrix.WORKSHOP_PACKAGE],
  ];
  const base = expected('matrix', pairs);
  assert.equal(workshopCacheVersion('matrix', matrix), base);

  const withNoise = {
    ...matrix,
    SECRET_TOKEN: 'synthetic-private',
    NODE_ENV: 'production',
    WORKSHOP_SECRET: 'synthetic-not-exact',
    APP_VARIANT_PRIVATE: 'synthetic-private-variant',
    EXPO_PUBLIC_UNDEFINED: undefined,
  };
  assert.equal(workshopCacheVersion('matrix', withNoise), base);

  for (const key of Object.keys(matrix)) {
    const changed = { ...matrix, [key]: matrix[key] + '-changed' };
    assert.notEqual(workshopCacheVersion('matrix', changed), base, key);
  }
});

const win32RejectedKeys = [
  ['EXPO_PUBLIC_guest', 'guest-secret-value'],
  ['EXPO_PUBLIC_Guest', 'guest-mixed-value'],
  ['EXPO_PUBLIC_api', 'api-lower-value'],
  ['EXPO_PUBLIC_Api', 'api-mixed-value'],
  ['expo_public_API', 'api-prefix-value'],
  ['expo_public_api', 'api-all-lower-value'],
  ['app_variant', 'app-variant-lower-value'],
  ['App_Variant', 'app-variant-mixed-value'],
  ['APP_variant', 'app-variant-partial-value'],
  ['workshop_id', 'workshop-id-lower-value'],
  ['Workshop_Id', 'workshop-id-mixed-value'],
  ['WORKSHOP_id', 'workshop-id-partial-value'],
  ['workshop_package', 'workshop-package-lower-value'],
  ['Workshop_Package', 'workshop-package-mixed-value'],
  ['WORKSHOP_package', 'workshop-package-partial-value'],
];

test('win32 rejects mixed/lowercase protected keys without leaking key or value', () => {
  for (const [key, value] of win32RejectedKeys) {
    assert.throws(
      () => workshopCacheVersion('reject', { [key]: value }, 'win32'),
      error => {
        assert.ok(error instanceof Error);
        const text = error.message;
        for (const name of [key, key.toUpperCase()]) {
          assert.equal(text.includes(name), false, name);
        }
        assert.equal(text.includes(value), false, value);
        return true;
      },
      key,
    );
  }
});

test('win32 valid subset digest matches linux', () => {
  const valid = {
    APP_VARIANT: 'variant',
    WORKSHOP_ID: 'id',
    WORKSHOP_PACKAGE: 'pkg',
    EXPO_PUBLIC_A: 'upper-a',
    EXPO_PUBLIC_Z: 'upper-z',
  };
  assert.equal(
    workshopCacheVersion('win', valid, 'win32'),
    workshopCacheVersion('win', valid, 'linux'),
  );
});

test('metro config exposes guest workshop cache version from env', () => {
  const require = createRequire(import.meta.url);
  const configPath = require.resolve('../metro.config.js');
  const prevEnv = process.env.EXPO_PUBLIC_GUEST_WORKSHOP;
  const prevCache = require.cache[configPath];
  try {
    process.env.EXPO_PUBLIC_GUEST_WORKSHOP = 'synthetic-guest-workshop';
    const expoDefaultConfig = require('expo/metro-config').getDefaultConfig(require('node:path').dirname(configPath));
    delete require.cache[configPath];
    const config = require('../metro.config.js');
    const expectedCacheVersion = workshopCacheVersion(expoDefaultConfig.cacheVersion, process.env);
    assert.ok(typeof config.cacheVersion === 'string');
    assert.ok(config.cacheVersion === expectedCacheVersion);
  } finally {
    if (prevEnv === undefined) delete process.env.EXPO_PUBLIC_GUEST_WORKSHOP;
    else process.env.EXPO_PUBLIC_GUEST_WORKSHOP = prevEnv;
    if (prevCache === undefined) delete require.cache[configPath];
    else require.cache[configPath] = prevCache;
  }
});
