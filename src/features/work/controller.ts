/**
 * Controlador del modo trabajo: enciende/apaga la jornada, inicia/termina viajes y convierte
 * cada lectura del GPS en un punto para la API. Todo pasa por la cola de salida, así funciona
 * sin señal y se sincroniza al volver.
 *
 * Es un módulo (no un componente) porque el GPS debe seguir aunque se cambie de pantalla.
 */

import { distanciaM } from '@/lib/geo';
import { esNativo, nuevoId, vibrar } from '@/lib/plataforma';
import { encolarOperacion, encolarPunto, pendientes, procesarCola } from './lib/outbox';
import { type ErrorGps, iniciarRastreo, type LecturaGps } from './lib/tracker';
import { type Plataforma, useTrabajoStore } from './store';

/** Precisión máxima aceptada para sumar distancia localmente. */
const PRECISION_MAXIMA_M = 50;

let detener: (() => Promise<void>) | null = null;
let arrancando = false;
let alSincronizar: (() => void) | null = null;

/** Registra la función que refresca los datos tras sincronizar (la pone `WorkRuntime`). */
export function definirAlSincronizar(funcion: (() => void) | null) {
  alSincronizar = funcion;
}

/** Envía lo pendiente y actualiza el contador. */
export async function sincronizar() {
  const vacia = await procesarCola();
  useTrabajoStore.getState().setPendientes(await pendientes());
  if (vacia) alSincronizar?.();
  return vacia;
}

/** Convierte una lectura del GPS en punto: suma distancia local y la encola. */
function alLeer(lectura: LecturaGps) {
  const estado = useTrabajoStore.getState();
  const jornada = estado.jornada;
  if (!jornada) return;

  let avance = 0;
  const previo = estado.ultimoPunto;
  if (lectura.accuracyM <= PRECISION_MAXIMA_M && previo) {
    const d = distanciaM(previo, lectura);
    const segundos = Math.max(1, (lectura.tiempo - previo.tiempo) / 1000);
    // Igual que en la API: sin "temblor" estando detenido ni saltos imposibles.
    if (d >= Math.max(lectura.accuracyM, previo.accuracyM, 5) && d / segundos < 55) avance = d;
  }
  if (lectura.accuracyM <= PRECISION_MAXIMA_M && (avance > 0 || !previo)) {
    estado.registrarPunto(
      { lat: lectura.lat, lng: lectura.lng, accuracyM: lectura.accuracyM, tiempo: lectura.tiempo },
      avance,
    );
  } else if (estado.estadoGps !== 'ok') {
    estado.setEstadoGps('ok');
  }

  void encolarPunto({
    clientId: nuevoId(),
    recordedAt: new Date(lectura.tiempo).toISOString(),
    latE7: Math.round(lectura.lat * 1e7),
    lngE7: Math.round(lectura.lng * 1e7),
    accuracyM: Math.round(lectura.accuracyM),
    speedCms: lectura.speedMs === null ? null : Math.round(Math.max(0, lectura.speedMs) * 100),
    bearingDeg: lectura.bearingDeg === null ? null : Math.round(((lectura.bearingDeg % 360) + 360) % 360),
    altitudeM: lectura.altitudeM === null ? null : Math.round(lectura.altitudeM),
    shiftClientId: jornada.clientId,
    tripClientId: estado.viaje?.clientId ?? null,
  }).then(async () => useTrabajoStore.getState().setPendientes(await pendientes()));
}

/** Traduce los errores del GPS al estado visible. */
function alFallar(error: ErrorGps) {
  useTrabajoStore.getState().setEstadoGps(error === 'sin-permiso' ? 'sin-permiso' : 'error');
}

/** Arranca el GPS si hay jornada activa y no está corriendo (también al reabrir la app). */
export async function asegurarRastreo() {
  if (detener || arrancando || !useTrabajoStore.getState().jornada) return;
  arrancando = true;
  try {
    useTrabajoStore.getState().setEstadoGps('buscando');
    detener = await iniciarRastreo(alLeer, alFallar);
  } catch {
    alFallar('error');
  } finally {
    arrancando = false;
  }
}

/** Detiene el GPS. */
async function detenerRastreo() {
  const funcion = detener;
  detener = null;
  await funcion?.().catch(() => undefined);
}

/**
 * Al entrar otra cuenta en el teléfono: detiene el GPS y olvida la jornada local, sin encolar su
 * cierre (lo pendiente queda en la cola con su dueño y se envía cuando vuelva a entrar).
 */
export async function soltarModoTrabajoLocal() {
  await detenerRastreo();
  useTrabajoStore.getState().terminarJornada();
  useTrabajoStore.getState().setPendientes(await pendientes());
}

/** Pide permiso de notificaciones en Android 13+ (lo necesita la notificación fija del GPS). */
async function pedirPermisoNotificaciones() {
  if (!esNativo()) return;
  try {
    const { FirebaseMessaging } = await import('@capacitor-firebase/messaging');
    const estado = await FirebaseMessaging.checkPermissions();
    if (estado.receive !== 'granted') await FirebaseMessaging.requestPermissions();
  } catch {
    // Sin el plugin o sin Firebase la notificación del GPS igual se intenta mostrar.
  }
}

/** Enciende el modo trabajo: crea la jornada y arranca el GPS. */
export async function encenderModoTrabajo() {
  if (useTrabajoStore.getState().jornada) return;
  await pedirPermisoNotificaciones();
  const jornada = { clientId: nuevoId(), startedAt: new Date().toISOString() };
  useTrabajoStore.getState().iniciarJornada(jornada);
  await encolarOperacion({ metodo: 'POST', ruta: '/work/shifts/start', cuerpo: jornada });
  vibrar('media');
  await asegurarRastreo();
  void sincronizar();
}

/**
 * Apaga el modo trabajo: detiene el GPS y cierra la jornada (si había un viaje abierto, la API
 * lo cancela).
 *
 * @returns El clientId de la jornada cerrada (para abrir su resumen).
 */
export async function apagarModoTrabajo() {
  const { jornada } = useTrabajoStore.getState();
  if (!jornada) return null;
  await detenerRastreo();
  await encolarOperacion({
    metodo: 'POST',
    ruta: `/work/shifts/${jornada.clientId}/end`,
    cuerpo: { endedAt: new Date().toISOString() },
  });
  useTrabajoStore.getState().terminarJornada();
  vibrar('media');
  await sincronizar();
  return jornada.clientId;
}

/** Inicia un viaje con pasajero. */
export async function iniciarViaje(platform: Plataforma) {
  const { jornada, viaje } = useTrabajoStore.getState();
  if (!jornada || viaje) return;
  const nuevo = { clientId: nuevoId(), startedAt: new Date().toISOString(), platform };
  useTrabajoStore.getState().iniciarViaje(nuevo);
  await encolarOperacion({
    metodo: 'POST',
    ruta: '/work/trips/start',
    cuerpo: { ...nuevo, shiftClientId: jornada.clientId },
  });
  vibrar('media');
  void sincronizar();
}

/** Datos con los que se cierra un viaje. */
export interface CierreViaje {
  fareCents: number;
  paymentMethod: 'cash' | 'transfer';
  commissionCents: number;
  platform: Plataforma;
}

/** Termina el viaje en curso con su tarifa (crea el ingreso y la comisión en la API). */
export async function terminarViaje(datos: CierreViaje) {
  const { viaje } = useTrabajoStore.getState();
  if (!viaje) return;
  await encolarOperacion({
    metodo: 'POST',
    ruta: `/work/trips/${viaje.clientId}/end`,
    cuerpo: { ...datos, endedAt: new Date().toISOString() },
  });
  useTrabajoStore.getState().terminarViaje();
  vibrar('media');
  await sincronizar();
}

/** Cancela el viaje en curso (sin cobro). */
export async function cancelarViaje() {
  const { viaje } = useTrabajoStore.getState();
  if (!viaje) return;
  await encolarOperacion({ metodo: 'POST', ruta: `/work/trips/${viaje.clientId}/cancel`, cuerpo: {} });
  useTrabajoStore.getState().terminarViaje();
  await sincronizar();
}
