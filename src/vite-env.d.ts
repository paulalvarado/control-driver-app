/**
 * Tipos de las variables de entorno de Vite usadas por la app (todas públicas).
 */
/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL de la API en producción; vacío en desarrollo (usa el proxy /api). */
  readonly VITE_API_URL?: string;
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_VAPID_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Versión de la app (package.json), inyectada por Vite en build. */
declare const __VERSION_APP__: string;
