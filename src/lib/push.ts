/**
 * Notificaciones push unificadas:
 * - Android (app nativa): `@capacitor-firebase/messaging` con el proyecto `control-driver-cd26`
 *   (google-services.json en el proyecto Android). Canal "avisos" con prioridad alta.
 * - Navegador (PWA): Firebase JS SDK + service worker (`lib/firebase.ts`, `sw.ts`).
 *
 * El token se registra en la API (`POST /push/devices`) con su plataforma, porque el mensaje
 * se arma distinto para cada una (ver lib/fcm.ts en la API).
 */
import { api } from './api-client';
import { etiquetaDispositivo, firebaseConfigurado, obtenerTokenPush, soportaPush } from './firebase';
import { esNativo } from './plataforma';

/** Carga el plugin nativo (solo en Android). */
const pluginNativo = () => import('@capacitor-firebase/messaging').then((m) => m.FirebaseMessaging);

/** true si este dispositivo puede recibir push. */
export async function pushDisponible(): Promise<boolean> {
  if (esNativo()) return true;
  return firebaseConfigurado && (await soportaPush());
}

/** true si el permiso ya está concedido (para refrescar el token sin preguntar). */
export async function permisoConcedido(): Promise<boolean> {
  if (esNativo()) {
    const estado = await (await pluginNativo()).checkPermissions();
    return estado.receive === 'granted';
  }
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

/**
 * Pide permiso (si hace falta), obtiene el token y lo registra en la API.
 *
 * @throws Error con un mensaje para el usuario si no hay permiso o soporte.
 */
export async function registrarDispositivo(pedirPermiso = false) {
  if (esNativo()) {
    const fm = await pluginNativo();
    let estado = await fm.checkPermissions();
    if (estado.receive !== 'granted' && pedirPermiso) estado = await fm.requestPermissions();
    if (estado.receive !== 'granted')
      throw new Error('No diste permiso de notificaciones. Actívalo en los ajustes de Android.');
    await fm
      .createChannel({ id: 'avisos', name: 'Avisos', description: 'Metas, cuotas, saldo y tanque', importance: 4 })
      .catch(() => undefined);
    const { token } = await fm.getToken();
    return api.post<{ id: number }>('/push/devices', { token, label: 'Android · App', platform: 'android' });
  }
  if (pedirPermiso && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') {
      throw new Error('No diste permiso de notificaciones. Puedes habilitarlo en los ajustes del navegador.');
    }
  }
  const token = await obtenerTokenPush();
  return api.post<{ id: number }>('/push/devices', { token, label: etiquetaDispositivo(), platform: 'web' });
}

/**
 * Escucha los toques en notificaciones nativas y abre la ruta indicada en `data.url`.
 *
 * @returns Función para dejar de escuchar.
 */
export async function escucharToquesNativos(abrir: (ruta: string) => void, alRecibir: () => void) {
  if (!esNativo()) return () => undefined;
  const fm = await pluginNativo();
  const toque = await fm.addListener('notificationActionPerformed', (evento) => {
    const datos = evento.notification.data as { url?: string } | undefined;
    if (datos?.url) abrir(datos.url);
  });
  const recibido = await fm.addListener('notificationReceived', () => alRecibir());
  return () => {
    void toque.remove();
    void recibido.remove();
  };
}
