/**
 * Rastreador GPS del modo trabajo.
 *
 * - Android (app nativa): plugin `@capacitor-community/background-geolocation` con servicio en
 *   primer plano: sigue recibiendo posiciones con la pantalla apagada o con inDriver/Waze al
 *   frente, y muestra una notificación fija mientras el modo trabajo está encendido.
 * - Navegador: `navigator.geolocation.watchPosition` (solo con la página abierta; sirve para
 *   probar desde la PC o usar la PWA con la pantalla encendida).
 *
 * El GPS solo corre con el modo trabajo encendido (D-014).
 */
import { registerPlugin } from '@capacitor/core';
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation';
import { esNativo } from '@/lib/plataforma';

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

/** Lectura del GPS normalizada. */
export interface LecturaGps {
  lat: number;
  lng: number;
  accuracyM: number;
  speedMs: number | null;
  bearingDeg: number | null;
  altitudeM: number | null;
  /** Milisegundos desde 1970. */
  tiempo: number;
}

/** Problemas que se informan a la interfaz. */
export type ErrorGps = 'sin-permiso' | 'no-disponible' | 'error';

/** Metros mínimos entre lecturas (el plugin no entrega posiciones más cercanas). */
const FILTRO_DISTANCIA_M = 15;

/**
 * Empieza a escuchar el GPS.
 *
 * @returns Función para detenerlo.
 */
export async function iniciarRastreo(
  alLeer: (lectura: LecturaGps) => void,
  alFallar: (error: ErrorGps) => void,
): Promise<() => Promise<void>> {
  if (esNativo()) {
    const id = await BackgroundGeolocation.addWatcher(
      {
        backgroundTitle: 'Modo trabajo encendido',
        backgroundMessage: 'Control Driver está registrando tus kilómetros. Apágalo desde la app.',
        requestPermissions: true,
        stale: false,
        distanceFilter: FILTRO_DISTANCIA_M,
      },
      (ubicacion, error) => {
        if (error) {
          alFallar(error.code === 'NOT_AUTHORIZED' ? 'sin-permiso' : 'error');
          return;
        }
        if (!ubicacion) return;
        alLeer({
          lat: ubicacion.latitude,
          lng: ubicacion.longitude,
          accuracyM: ubicacion.accuracy,
          speedMs: ubicacion.speed,
          bearingDeg: ubicacion.bearing,
          altitudeM: ubicacion.altitude,
          tiempo: ubicacion.time ?? Date.now(),
        });
      },
    );
    return async () => {
      await BackgroundGeolocation.removeWatcher({ id });
    };
  }

  if (!('geolocation' in navigator)) {
    alFallar('no-disponible');
    return async () => undefined;
  }
  const id = navigator.geolocation.watchPosition(
    (p) =>
      alLeer({
        lat: p.coords.latitude,
        lng: p.coords.longitude,
        accuracyM: p.coords.accuracy,
        speedMs: p.coords.speed,
        bearingDeg: p.coords.heading,
        altitudeM: p.coords.altitude,
        tiempo: p.timestamp,
      }),
    (e) => alFallar(e.code === e.PERMISSION_DENIED ? 'sin-permiso' : 'error'),
    { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
  );
  return async () => navigator.geolocation.clearWatch(id);
}

/** Abre los ajustes de la app en Android (para conceder la ubicación si se negó). */
export function abrirAjustesDeUbicacion() {
  if (esNativo()) BackgroundGeolocation.openSettings().catch(() => undefined);
}
