# Control Driver — App

App de **Control Driver** para conductores de plataformas como inDriver: muestra cuánto falta para la meta del día, cuánto se ganó de verdad después de gasolina, comisiones y gastos, y registra la jornada con GPS en segundo plano. Funciona como PWA y como app de Android (Capacitor).

La API está en [control-driver-api](https://github.com/paulalvarado/control-driver-api), junto con la [documentación general](https://github.com/paulalvarado/control-driver-api/blob/main/docs/general/README.md).

## Qué hace

- **Inicio centrado en la meta:** anillos animados con el avance del día, la semana y el mes.
- **Modo trabajo:** iniciar y terminar jornada y viajes con uno o dos toques, pensado para usar dentro del vehículo.
- **Rastreo en segundo plano** en Android, con notificación fija, y mapa en vivo (MapLibre) para seguir la jornada desde otro dispositivo.
- **Gasolina, billetera de inDriver, gastos del día y deudas,** con formularios cortos y valores por defecto.
- **Reportes** de ganancia por hora, por km y por día de la semana.
- **Notificaciones push** en el navegador (Firebase) y nativas en Android.
- **Tutoriales guiados** paso a paso en cada pantalla.

## Detalles técnicos

- **Cola de salida (outbox):** viajes, jornadas y puntos GPS se guardan en el teléfono y se envían cuando vuelve la señal; la API los deduplica por `client_id`.
- **Offline:** service worker propio (Workbox, `injectManifest`) y caché de TanStack Query persistida en IndexedDB.
- **Un solo código para web y Android:** el shell de Capacitor carga la app desplegada, así que un push a `main` actualiza también el teléfono. Solo hace falta un APK nuevo si cambian plugins nativos o permisos.
- **APK firmado en GitHub Actions** al crear una etiqueta `android-v*`, publicado como Release.
- **Animaciones** con Motion (`LazyMotion` + `m.*`), solo `transform` y `opacity`, y respetando `prefers-reduced-motion`.
- Formularios con React Hook Form + Zod, estado global con Zustand.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · Motion · TanStack Query · React Router · Zustand · React Hook Form + Zod · MapLibre GL · Capacitor 8 (Android, geolocalización en segundo plano, Firebase Messaging) · vite-plugin-pwa · Vitest · Biome

## Correr en local

Con la [API](https://github.com/paulalvarado/control-driver-api) levantada en Docker en el puerto 3000, crea un `.env` con las variables descritas en [docs/README.md](docs/README.md) y luego:

```bash
npm install
npm run dev          # http://localhost:5173 (proxy de /api hacia la API)
npm test
npm run typecheck && npm run lint
```

Android: ver [docs/android.md](docs/android.md).

## Documentación

- [Documentación de la app](docs/README.md): estructura, rutas y convenciones.
- [App Android](docs/android.md): shell de Capacitor, permisos, APK y desarrollo con el teléfono.
- [Documentación general](https://github.com/paulalvarado/control-driver-api/blob/main/docs/general/README.md): visión, arquitectura, rastreo, modelo de datos y decisiones.
