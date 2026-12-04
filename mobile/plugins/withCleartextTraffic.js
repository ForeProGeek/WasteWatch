const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins');

/**
 * Enables cleartext HTTP traffic in AndroidManifest.xml so the standalone APK
 * can communicate with a local/LAN backend server (e.g. http://10.160.228.230:5000).
 */
module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (modConfig) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(
      modConfig.modResults
    );
    mainApplication.$['android:usesCleartextTraffic'] = 'true';
    return modConfig;
  });
};
