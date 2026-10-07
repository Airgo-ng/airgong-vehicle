// Builds on app.json and adds the Google Maps Android key from the EAS environment variable
// GOOGLE_MAPS_ANDROID_API_KEY, so the key is never stored in git. Without the key the app keeps
// its fallback map instead of showing a blank Google map.
module.exports = ({ config }) => {
  const googleMapsKey = (process.env.GOOGLE_MAPS_ANDROID_API_KEY || '').trim();
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      ...(googleMapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: googleMapsKey }]] : []),
    ],
    extra: { ...config.extra, googleMapsEnabled: Boolean(googleMapsKey) },
  };
};
