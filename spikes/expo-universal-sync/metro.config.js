const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite's web adapter imports a WASM worker. Expo documents this as a
// required condition for web support, which is still alpha as of SDK 54.
config.resolver.assetExts.push('wasm');

module.exports = config;
