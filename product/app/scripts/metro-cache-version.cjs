'use strict';

// Ordena y hashea las variables de entorno relevantes.
function workshopCacheVersion(prefix, env, platform = process.platform) {
  const source = env || {};
  const keys = Object.keys(source);
  const isRelevant = (key) => key.startsWith('EXPO_PUBLIC_') ||
    key === 'APP_VARIANT' ||
    key === 'WORKSHOP_ID' ||
    key === 'WORKSHOP_PACKAGE';

  if (platform === 'win32') {
    for (const key of keys) {
      const upper = key.toUpperCase();
      if (
        (upper.startsWith('EXPO_PUBLIC_') ||
          upper === 'APP_VARIANT' ||
          upper === 'WORKSHOP_ID' ||
          upper === 'WORKSHOP_PACKAGE') &&
        key !== upper
      ) {
        throw new Error('Variable de entorno no válida.');
      }
    }
  }

  const pairs = keys
    .filter(isRelevant)
    .map((key) => [key, source[key]])
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  const digest = require('node:crypto')
    .createHash('sha256')
    .update(JSON.stringify(pairs), 'utf8')
    .digest('hex');

  return `${prefix}:${digest}`;
}

module.exports = { workshopCacheVersion };
