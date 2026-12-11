const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The shared protocol and domain live outside this project and are shared with the Worker.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../shared')];

// The web app loads its brand fonts as Latin WOFF2 (#233); Metro does not treat .woff2 as an asset by default.
config.resolver.assetExts = [...config.resolver.assetExts, 'woff2'];

module.exports = config;
