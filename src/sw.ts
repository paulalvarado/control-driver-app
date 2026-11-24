/**
 * Service worker de la PWA (estrategia injectManifest de vite-plugin-pwa).
 *
 * Responsabilidades:
 *  1. Precache de la app (HTML, JS, CSS, fuentes, iconos) para abrir sin conexión.
 *  2. Navegación SPA: cualquier ruta sirve index.html, excepto /api.
 *  3. Activar la nueva versión cuando el usuario acepta el aviso de actualización.
 *
 * Las respuestas de la API NO se cachean aquí: los datos offline los maneja TanStack Query.
 * Las notificaciones push se agregan en la fase 4 (docs/10-roadmap.md).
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
