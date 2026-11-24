/**
 * Integración con Firebase Cloud Messaging en la app (no en el service worker).
 *
 * - Pide el token del dispositivo usando el service worker de la PWA (uno solo para todo).
 * - Los mensajes los recibe y muestra `src/sw.ts` (con la app abierta o cerrada).
 * - El SDK se carga de forma diferida: no pesa en el arranque de la app.
 *
 * La configuración web de Firebase es pública por diseño (va en el bundle).
 */
import { esIos, esPwaInstalada } from './pwa-install';

/** Configuración web del proyecto de Firebase (variables VITE_*). */
export const configFirebase = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

/** Clave pública VAPID (Firebase → Cloud Messaging → Web Push certificates). */
const claveVapid = import.meta.env.VITE_FIREBASE_VAPID_KEY;

/** true si la app tiene la configuración web y la clave VAPID. */
export const firebaseConfigurado = Boolean(
  configFirebase.apiKey && configFirebase.projectId && configFirebase.appId && claveVapid,
);

/**
 * Nombre legible del dispositivo para la lista de Ajustes: "iPhone · Safari · App".
 */
export function etiquetaDispositivo(): string {
  const ua = navigator.userAgent;
  const sistema = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua) || esIos()
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Mac/.test(ua)
            ? 'Mac'
            : 'Dispositivo';
  const navegador = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Navegador';
  return [sistema, navegador, esPwaInstalada() ? 'App' : null].filter(Boolean).join(' · ');
}

/** Carga el SDK de mensajería y devuelve la instancia (o null si el navegador no lo soporta). */
async function mensajeria() {
  if (!firebaseConfigurado || !('serviceWorker' in navigator)) return null;
  const [{ initializeApp, getApps }, { getMessaging, isSupported }] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ]);
  if (!(await isSupported())) return null;
  const app = getApps()[0] ?? initializeApp(configFirebase);
  return getMessaging(app);
}

/**
 * true si este navegador puede recibir notificaciones push.
 */
export async function soportaPush(): Promise<boolean> {
  return typeof Notification !== 'undefined' && (await mensajeria()) !== null;
}

/**
 * Obtiene el token FCM de este dispositivo. Requiere permiso de notificaciones concedido.
 *
 * @throws Error si el navegador no soporta push o Firebase no está configurado.
 */
export async function obtenerTokenPush(): Promise<string> {
  const instancia = await mensajeria();
  if (!instancia) throw new Error('Este navegador no admite notificaciones push');
  const { getToken } = await import('firebase/messaging');
  const registro = await navigator.serviceWorker.ready;
  return getToken(instancia, { vapidKey: claveVapid, serviceWorkerRegistration: registro });
}
