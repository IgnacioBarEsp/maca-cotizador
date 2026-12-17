const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const { workshopCacheVersion } = require('./scripts/metro-cache-version.cjs');

config.cacheVersion = workshopCacheVersion(config.cacheVersion, process.env);
require('./scripts/entry-art-117.cjs').readEntryArt(process.env);

// The shared protocol and domain live outside this project and are shared with the Worker.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../shared')];

// The web app loads its brand fonts as Latin WOFF2 (#233); Metro does not treat .woff2 as an asset by default.
config.resolver.assetExts = [...config.resolver.assetExts, 'woff2'];

// React Navigation trae los íconos de un encabezado que no dibujamos (`headerShown: false`). En la web se publicarían en
// una ruta con «@», que Cloudflare responde con una redirección (307) y rompe la copia sin conexión (#231).
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromElements = /[\\/]@react-navigation[\\/]elements[\\/]/.test(context.originModulePath);
  if (platform === 'web' && fromElements && moduleName.endsWith('.png')) return { type: 'empty' };
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
