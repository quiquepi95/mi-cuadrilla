import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.micuadrilla.app',
  appName: 'Mi Cuadrilla',
  webDir: 'www',
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#1a1a2e',
      showSpinner: false,
    },
    SystemBars: {
      style: 'DARK',
    },
    App: {
      // Esquema de URL propio para recibir la redirección de Google OAuth en Android
      appUrlOpen: 'com.micuadrilla.app://',
    },
  },
};

export default config;
