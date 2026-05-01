import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.buzz.social',
  appName: 'Buzz',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
