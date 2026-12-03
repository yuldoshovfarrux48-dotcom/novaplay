import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.novaplay.puzzle',
  appName: 'Nova Block',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#172554',
    allowMixedContent: false,
  },
};

export default config;
