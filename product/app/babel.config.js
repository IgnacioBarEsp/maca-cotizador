const path = require('node:path');

// babel-preset-expo comes with expo and is not hoisted to this project's node_modules.
const expoPreset = require.resolve('babel-preset-expo', { paths: [path.dirname(require.resolve('expo/package.json'))] });

/**
 * Only the web changes (#233): the worklets plugin runs with `omitNativeOnlyData`, which leaves out of the bundle the
 * worklet data only Android and iPhone use. On the phones the preset adds the plugin itself, exactly as before.
 * The preset's own copy is turned off on the web so the plugin does not run twice.
 */
module.exports = function babelConfig(api) {
  const web = api.caller((caller) => caller?.platform === 'web');
  return {
    presets: [[expoPreset, { web: { worklets: false, reanimated: false } }]],
    plugins: web ? [require('./scripts/entry-art-117.cjs').entryArtPlugin, ['react-native-worklets/plugin', { omitNativeOnlyData: true }]] : [require('./scripts/entry-art-117.cjs').entryArtPlugin],

  };
};
