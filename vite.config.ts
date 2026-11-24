/**
 * Configuración de Vite para la PWA de Control Driver.
 *
 * - React + Tailwind CSS v4 (plugin oficial).
 * - PWA con estrategia `injectManifest`: el service worker propio vive en `src/sw.ts` y el
 *   plugin le inyecta la lista de precache. Un único SW servirá también a Firebase Messaging.
 * - Proxy de `/api` hacia la API en Docker para que la cookie de sesión funcione sin CORS.
 */
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import paquete from './package.json' with { type: 'json' };

/** Colores de la opción de diseño B · Noche (deben coincidir con src/styles/index.css). */
const COLOR_FONDO = '#0B0D12';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    // Versión de la app disponible en el código (descarta la caché offline al cambiar de versión).
    define: { __VERSION_APP__: JSON.stringify(paquete.version) },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'prompt',
        injectRegister: false,
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
          // MapLibre (~1 MB) se descarga solo al abrir un mapa; sin señal el mapa no sirve igual.
          globIgnores: ['**/MapaBase-*.js', '**/MapaBase-*.css', '**/maplibre-gl-worker*'],
        },
        manifest: {
          name: 'Control Driver',
          short_name: 'Driver',
          description: 'Metas, ganancias y gastos del conductor',
          lang: 'es',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          theme_color: COLOR_FONDO,
          background_color: COLOR_FONDO,
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          shortcuts: [
            { name: 'Modo trabajo', url: '/jornada', icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }] },
          ],
        },
        devOptions: { enabled: true, type: 'module', navigateFallback: 'index.html' },
      }),
    ],
    // MapLibre crea su worker con new URL(..., import.meta.url): el pre-empaquetado de Vite en
    // desarrollo rompe esa URL, así que se excluye.
    optimizeDeps: { exclude: ['maplibre-gl'] },
    // Workers como módulos ES (el de MapLibre usa import).
    worker: { format: 'es' },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      // Accesible desde el teléfono en la red local (app Android en desarrollo).
      host: true,
      proxy: {
        '/api': { target: env.VITE_DEV_API_PROXY || 'http://localhost:3000', changeOrigin: true },
      },
    },
    preview: { port: 4173 },
  };
});
