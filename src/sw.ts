/**
 * Service worker de la PWA (estrategia injectManifest de vite-plugin-pwa).
 *
 * Responsabilidades:
 *  1. Precache de la app (HTML, JS, CSS, fuentes, iconos) para abrir sin conexión.
 *  2. Navegación SPA: cualquier ruta sirve index.html, excepto /api.
 *  3. Activar la nueva versión cuando el usuario acepta el aviso de actualización.
 *  4. Push web (Firebase Cloud Messaging): los mensajes llegan solo con `data` y aquí se arma la
 *     notificación, con la app abierta o cerrada. En Android nativo el push lo maneja el plugin.
 *  5. Al tocar una notificación, enfocar la app abierta o abrirla en la ruta indicada.
 *
 * Las respuestas de la API NO se cachean aquí: los datos offline los maneja TanStack Query.
 */
/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/api\//] }));

/** El aviso "Actualizar" de la app envía SKIP_WAITING para activar la versión nueva. */
self.addEventListener('message', (evento) => {
  if (evento.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

/** Datos que la API envía en cada push (ver MensajePush en la API). */
type DatosPush = Record<string, string | undefined>;

/** Extrae los datos del mensaje de FCM (`{ data, notification?, ... }`). */
function leerDatosPush(contenido: PushMessageData | null): DatosPush {
  try {
    const mensaje = (contenido?.json() ?? {}) as { data?: DatosPush; notification?: { title?: string; body?: string } };
    return { title: mensaje.notification?.title, body: mensaje.notification?.body, ...mensaje.data };
  } catch {
    return { body: contenido?.text() };
  }
}

self.addEventListener('push', (evento) => {
  const datos = leerDatosPush(evento.data);
  evento.waitUntil(
    Promise.all([
      self.registration.showNotification(datos.title ?? 'Control Driver', {
        body: datos.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-64x64.png',
        tag: datos.tag,
        data: { url: datos.url ?? '/' },
      }),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
        for (const v of ventanas) v.postMessage({ type: 'PUSH_RECIBIDO', datos });
      }),
    ]),
  );
});

/** Al tocar la notificación: enfoca una ventana abierta o abre una nueva en la ruta indicada. */
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const url = (evento.notification.data as { url?: string } | undefined)?.url ?? '/';
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (ventanas) => {
      for (const ventana of ventanas) {
        if ('focus' in ventana) {
          await ventana.navigate(url).catch(() => undefined);
          return ventana.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
