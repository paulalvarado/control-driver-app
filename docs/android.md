# App Android (Capacitor)

La app de Android es un shell nativo de Capacitor que **carga la app desplegada** (`https://driver-app.paulperez.dev`, ver `capacitor.config.ts`). Lo nativo que aporta:

| Pieza | Para qué |
|-------|----------|
| `@capacitor-community/background-geolocation` | GPS con la pantalla apagada (servicio en primer plano con notificación fija), solo con el modo trabajo encendido |
| `CapacitorHttp` (en `@capacitor/core`) | Envío de puntos GPS por HTTP nativo: Android frena las peticiones del WebView tras ~5 min en segundo plano |
| `@capacitor-firebase/messaging` | Notificaciones push nativas. Necesita `android/app/google-services.json`, que no está en el repo: en local se descarga de la consola de Firebase y en GitHub Actions sale del secreto `GOOGLE_SERVICES_JSON` (el archivo en base64) |
| `@capacitor/haptics`, `@capacitor/network`, `@capacitor/app` | Vibración, reconexión y vuelta a primer plano |

Como el shell carga la web desplegada, **un push a `main` actualiza también el teléfono**. Solo hace falta un APK nuevo si cambian plugins, permisos o íconos.

## Instalar en el teléfono

1. Descarga el `.apk` del último Release de `paulalvarado/control-driver-app` (desde el teléfono).
2. Ábrelo y permite "Instalar apps de este origen".
3. Al abrir: inicia sesión → **Jornada → Encender modo trabajo** → acepta ubicación "Mientras se usa la app" y notificaciones.
4. Ajustes de Android → Apps → Control Driver → Batería → **Sin restricciones** (si no, Samsung/Xiaomi pueden cortar el GPS).
5. Más → Ajustes → **Notificaciones → Activar aquí** para recibir avisos.

## Generar el APK

- GitHub Actions (`.github/workflows/android.yml`) lo construye al subir una etiqueta:
  ```bash
  git tag android-v1.0.0 && git push origin android-v1.0.0
  ```
  También se puede lanzar a mano desde la pestaña Actions.
- Con los secretos `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD` genera un **APK de release firmado**. Sin ellos genera un APK de depuración (sirve para probar, pero no se puede actualizar encima de uno de release).
- El keystore (`control-driver.jks`) y sus contraseñas viven **fuera del repo** y solo se cargan como secretos de GitHub (`ANDROID_KEYSTORE_*`). Guarda una copia segura: sin él no se pueden publicar actualizaciones con la misma firma.

## Desarrollo con el teléfono

1. En `.env`: `CAP_SERVER_URL=http://<IP-de-la-PC>:5173` (la PC y el teléfono en la misma red).
2. `npm run dev` (Vite escucha en la red local) y la API en Docker.
3. `npx cap sync android` y abrir `android/` en Android Studio → Run en el teléfono.
4. Al terminar, quita `CAP_SERVER_URL` del `.env` para volver a producción.

El emulador permite simular rutas GPS (Extended controls → Location → Routes).

## Íconos

Generados con `@capacitor/assets` desde `public/favicon.svg` (`assets/`):

```bash
npx capacitor-assets generate --android --iconBackgroundColor '#0B0D12' --splashBackgroundColor '#0B0D12'
```
