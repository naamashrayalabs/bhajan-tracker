import type { CapacitorConfig } from '@capacitor/cli';

const liveReloadUrl = process.env.CAP_LIVE_RELOAD_URL?.trim();

const config: CapacitorConfig = {
  appId: 'com.naamashrayalabs.bhajantracker',
  appName: 'Bhajan Tracker',
  webDir: 'dist',
  ...(liveReloadUrl
    ? {
        server: {
          url: liveReloadUrl,
          cleartext: true,
        },
      }
    : {}),
};

export default config;
