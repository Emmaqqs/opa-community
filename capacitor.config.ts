import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.opa.app',
  appName: 'OPA',
  webDir: 'public',
  server: {
    url: 'http://127.0.0.1:3000/',
    cleartext: true
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
