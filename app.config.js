const { withAndroidManifest } = require('expo/config-plugins');

// Agora (in-app calls) asks for the camera and Bluetooth. Our calls are voice-only, so the camera
// permission is removed and these parts are marked optional: phones without them can still install
// the app from Play.
const OPTIONAL_HARDWARE = [
  'android.hardware.camera',
  'android.hardware.camera.autofocus',
  'android.hardware.microphone',
  'android.hardware.bluetooth',
];

function withOptionalHardware(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const features = manifest['uses-feature'] || [];
    for (const name of OPTIONAL_HARDWARE) {
      const existing = features.find((feature) => feature.$ && feature.$['android:name'] === name);
      if (existing) existing.$['android:required'] = 'false';
      else features.push({ $: { 'android:name': name, 'android:required': 'false' } });
    }
    manifest['uses-feature'] = features;
    return mod;
  });
}

// Builds on app.json and adds the Google Maps Android key from the EAS environment variable
// GOOGLE_MAPS_ANDROID_API_KEY, so the key is never stored in git. Without the key the app keeps
// its fallback map instead of showing a blank Google map.
module.exports = ({ config }) => {
  const googleMapsKey = (process.env.GOOGLE_MAPS_ANDROID_API_KEY || '').trim();
  return withOptionalHardware({
    ...config,
    android: {
      ...config.android,
      blockedPermissions: [...new Set([...(config.android?.blockedPermissions || []), 'android.permission.CAMERA'])],
    },
    plugins: [
      ...(config.plugins || []),
      ...(googleMapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: googleMapsKey }]] : []),
    ],
    extra: { ...config.extra, googleMapsEnabled: Boolean(googleMapsKey) },
  });
};
