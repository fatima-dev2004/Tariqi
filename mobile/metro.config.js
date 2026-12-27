const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Expo's tunnel helper stores its own temporary dependencies inside this
// project. They are unrelated to the app bundle and can overwhelm Metro's
// recursive file watcher on Windows.
config.resolver.blockList = [
  ...config.resolver.blockList,
  new RegExp('(^|[\\\\/])\\.expo-tunnel-runtime([\\\\/]|$)'),
];

module.exports = config;
