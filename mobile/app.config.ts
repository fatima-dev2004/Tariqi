import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'TARIQI',
  slug: 'tariqi-smart-city-mobility',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'tariqi',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'ma.tariqi.mobility',
    supportsTablet: false,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'TARIQI utilise votre position pour afficher le trafic autour de vous, calculer vos itinéraires et localiser vos signalements.',
      NSCameraUsageDescription: 'TARIQI utilise l’appareil photo pour illustrer vos signalements.',
      NSPhotoLibraryUsageDescription: 'TARIQI accède à vos photos pour illustrer vos signalements.',
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
    },
  },
  android: {
    package: 'ma.tariqi.mobility',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0A0015',
    },
    permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'CAMERA', 'POST_NOTIFICATIONS'],
    config: {
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY ?? '' },
    },
  },
  plugins: [
    'expo-secure-store',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#0A0015' }],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'TARIQI utilise votre position pour afficher le trafic autour de vous et vous guider.',
      },
    ],
    ['expo-notifications', { color: '#B026FF' }],
    [
      'expo-image-picker',
      {
        photosPermission: 'TARIQI accède à vos photos pour illustrer vos signalements.',
        cameraPermission: 'TARIQI utilise l’appareil photo pour illustrer vos signalements.',
      },
    ],
  ],
  extra: {
    eas: { projectId: process.env.EAS_PROJECT_ID || undefined },
  },
};

export default config;
