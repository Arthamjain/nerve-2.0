import type { ExpoConfig } from 'expo/config';

// Health Connect read permissions: only the types Nerve 2.0 reads (Play policy: least access).
// The Fitbit Air reaches Health Connect through the Google Health app.
const HEALTH_READ = [
  'STEPS', 'HEART_RATE', 'RESTING_HEART_RATE', 'HEART_RATE_VARIABILITY', 'RESPIRATORY_RATE', 'SKIN_TEMPERATURE',
  'OXYGEN_SATURATION', 'SLEEP', 'EXERCISE', 'DISTANCE', 'TOTAL_CALORIES_BURNED', 'ACTIVE_CALORIES_BURNED', 'VO2_MAX', 'WEIGHT', 'HEIGHT',
].map((t) => `android.permission.health.READ_${t}`);

const config: ExpoConfig = {
  name: 'Nerve 2.0',
  slug: 'nerve-2',
  version: '2.0.0',
  scheme: 'nerve2',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  backgroundColor: '#000000',
  android: {
    package: 'com.arthamjain.nerve2',
    versionCode: 1,
    // health data stays out of cloud backups
    allowBackup: false,
    adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', monochromeImage: './assets/adaptive-mono.png', backgroundColor: '#000000' },
    permissions: [
      ...HEALTH_READ,
      'android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND',
      'android.permission.health.READ_HEALTH_DATA_HISTORY',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.VIBRATE',
    ],
    blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.CAMERA'],
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    ['expo-splash-screen', { image: './assets/adaptive-icon.png', imageWidth: 180, backgroundColor: '#000000' }],
    'expo-font',
    'expo-secure-store',
    'expo-background-task',
    ['expo-sqlite', { useSQLCipher: true }],
    'react-native-health-connect',
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#F6A821' }],
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 28,
          // R8 stripped WorkManager's Room constructor in the first Nerve; off until keep rules cover every library
          enableProguardInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
        },
      },
    ],
  ],
  experiments: { typedRoutes: false },
};

export default config;
