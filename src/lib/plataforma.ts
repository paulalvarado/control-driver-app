/**
 * Capa de plataforma: decide si la app corre dentro del shell nativo de Android (Capacitor) o
 * en el navegador, y ofrece utilidades que se comportan distinto en cada caso (vibración, HTTP
 * nativo, identificadores).
 *
 * El shell de Android carga esta misma app desde https://driver-app.paulperez.dev y Capacitor
 * inyecta su puente: `Capacitor.isNativePlatform()` es true solo ahí.
 */
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/** true dentro de la app de Android. */
export const esNativo = () => Capacitor.isNativePlatform();

/** URL base de la API (absoluta; en desarrollo, la del proxy de Vite en este mismo origen). */
export const URL_API = `${import.meta.env.VITE_API_URL || window.location.origin}/api/v1`;

/** Identificador único para registros creados en el teléfono (jornadas, viajes, puntos). */
export function nuevoId(): string {
  return crypto.randomUUID();
}

/** Vibración corta de confirmación (háptica nativa en Android; `navigator.vibrate` en la web). */
export function vibrar(intensidad: 'ligera' | 'media' = 'ligera') {
  if (esNativo()) {
    Haptics.impact({ style: intensidad === 'ligera' ? ImpactStyle.Light : ImpactStyle.Medium }).catch(() => undefined);
  } else if ('vibrate' in navigator) {
    navigator.vibrate?.(intensidad === 'ligera' ? 10 : 25);
  }
}

/** Clave del token de dispositivo en este teléfono (ver `POST /auth/device-token`). */
const CLAVE_TOKEN = 'cd-device-token';

/** Guarda el token de dispositivo para el envío nativo. */
export function guardarTokenDispositivo(token: string) {
  localStorage.setItem(CLAVE_TOKEN, token);
}

/** Borra el token de dispositivo (al cerrar sesión). */
export function borrarTokenDispositivo() {
  localStorage.removeItem(CLAVE_TOKEN);
}

/** Respuesta mínima de un envío. */
export interface RespuestaEnvio {
  status: number;
  data: unknown;
}

/**
 * Envía una petición a la API para el modo trabajo.
 *
 * - En Android usa HTTP nativo (CapacitorHttp): Android frena las peticiones del WebView tras
 *   unos minutos en segundo plano, y el GPS sigue enviando con la pantalla apagada. Se
 *   autentica con el token de dispositivo (`Authorization: Bearer`).
 * - En el navegador usa `fetch` con la cookie de sesión.
 *
 * @throws Error si no hay conexión (para reintentar después).
 */
export async function enviarApi(metodo: 'POST' | 'PATCH', ruta: string, cuerpo: unknown): Promise<RespuestaEnvio> {
  if (esNativo()) {
    const token = localStorage.getItem(CLAVE_TOKEN);
    const respuesta = await CapacitorHttp.request({
      url: `${URL_API}${ruta}`,
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      data: cuerpo,
      connectTimeout: 15_000,
      readTimeout: 20_000,
    });
    return { status: respuesta.status, data: respuesta.data };
  }
  const respuesta = await fetch(`${URL_API}${ruta}`, {
    method: metodo,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  return { status: respuesta.status, data: await respuesta.json().catch(() => null) };
}
