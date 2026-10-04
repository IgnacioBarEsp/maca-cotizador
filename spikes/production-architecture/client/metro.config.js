const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The protocol core lives outside this project and is shared with the Worker and the simulator.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../protocol')];

module.exports = config;
