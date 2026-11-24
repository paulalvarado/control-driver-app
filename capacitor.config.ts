/**
 * Configuración de Capacitor (app Android).
 *
 * - El shell nativo CARGA la app desplegada (`server.url`, decisión D-008 en docs/11): cada push
 *   a `main` actualiza también el teléfono y la cookie de sesión funciona igual que en el
 *   navegador. Solo hace falta un APK nuevo si cambian plugins o permisos.
 * - En desarrollo, `CAP_SERVER_URL` en el .env apunta al Vite de la PC (http://IP:5173).
 * - `useLegacyBridge`: requerido por el plugin de ubicación para que Android no detenga las
 *   posiciones tras 5 minutos en segundo plano.
 */
import type { CapacitorConfig } from '@capacitor/cli';

// El CLI corre en Node: se lee el único .env del repo si existe.
try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env (p. ej. en GitHub Actions): se usa la URL de producción.
}

const urlServidor = process.env.CAP_SERVER_URL || 'https://driver-app.paulperez.dev';

const config: CapacitorConfig = {
  appId: 'dev.paulperez.controldriver',
  appName: 'Control Driver',
  webDir: 'dist',
  server: {
    url: urlServidor,
    cleartext: urlServidor.startsWith('http://'),
    androidScheme: 'https',
    allowNavigation: ['driver-app.paulperez.dev', 'driver-api.paulperez.dev'],
  },
  android: {
    useLegacyBridge: true,
    backgroundColor: '#0B0D12',
  },
  plugins: {
    FirebaseMessaging: { presentationOptions: ['badge', 'sound', 'alert'] },
    CapacitorHttp: { enabled: false },
  },
};

export default config;
