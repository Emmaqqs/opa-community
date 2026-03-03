import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.opa.app',
  appName: 'OPA',
  webDir: 'public',
  server: {
    url: 'https://opa-five-ruddy.vercel.app',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
