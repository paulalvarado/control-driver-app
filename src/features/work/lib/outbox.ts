/**
 * Cola de salida del modo trabajo, guardada en IndexedDB (sobrevive a cierres de la app y a la
 * falta de señal).
 *
 * - Operaciones (iniciar/terminar jornada y viaje) se envían en orden, una por una.
 * - Puntos GPS se envían en lotes de hasta 200, después de las operaciones.
 * - La API es idempotente por `clientId`: si un envío se repite (p. ej. se cortó la respuesta),
 *   no se duplica nada.
 * - Error de red o 5xx → se deja en la cola y se reintenta. 401 → se espera a que haya sesión.
 *   Otros 4xx → la operación es inválida y se descarta (para no bloquear la cola).
 * - Cada elemento lleva el usuario que lo generó (`uid`): solo se envía con la sesión de ese
 *   usuario. Si en el teléfono entra otra cuenta, lo pendiente espera a que vuelva su dueño
 *   (no se manda a nombre de otro). Lo encolado antes del multiusuario es del usuario 1.
 */
import { createStore, get, set } from 'idb-keyval';
import { enviarApi } from '@/lib/plataforma';
import { USUARIO_ANTERIOR, usuarioDelDispositivo } from '@/lib/usuario-dispositivo';

/** Operación pendiente. */
export interface OperacionPendiente {
  id: string;
  /** Usuario que la generó (falta en lo encolado antes del multiusuario). */
  uid?: number;
  metodo: 'POST' | 'PATCH';
  ruta: string;
  cuerpo: unknown;
}

/** Punto GPS pendiente (forma que espera la API). */
export interface PuntoPendiente {
  /** Usuario que lo generó (falta en lo encolado antes del multiusuario). */
  uid?: number;
  clientId: string;
  recordedAt: string;
  latE7: number;
  lngE7: number;
  accuracyM: number;
  speedCms: number | null;
  bearingDeg: number | null;
  altitudeM: number | null;
  shiftClientId: string;
  tripClientId: string | null;
}

const almacen = createStore('cd-modo-trabajo', 'cola');
const LOTE_MAXIMO = 200;

/** Serializa las escrituras a IndexedDB (un solo hilo, pero varias promesas a la vez). */
let cadena: Promise<unknown> = Promise.resolve();
function enSerie<T>(tarea: () => Promise<T>): Promise<T> {
  const siguiente = cadena.then(tarea, tarea);
  cadena = siguiente.catch(() => undefined);
  return siguiente;
}

const leerOps = async () => (await get<OperacionPendiente[]>('ops', almacen)) ?? [];
const leerPuntos = async () => (await get<PuntoPendiente[]>('puntos', almacen)) ?? [];

/** true si el elemento es del usuario indicado. */
const esDe = (uid: number) => (e: { uid?: number }) => (e.uid ?? USUARIO_ANTERIOR) === uid;

/** Agrega una operación al final de la cola. */
export function encolarOperacion(op: Omit<OperacionPendiente, 'id' | 'uid'>) {
  return enSerie(async () => {
    const ops = await leerOps();
    ops.push({ ...op, id: crypto.randomUUID(), uid: usuarioDelDispositivo() });
    await set('ops', ops, almacen);
  });
}

/** Agrega un punto GPS a la cola. */
export function encolarPunto(punto: Omit<PuntoPendiente, 'uid'>) {
  return enSerie(async () => {
    const puntos = await leerPuntos();
    puntos.push({ ...punto, uid: usuarioDelDispositivo() });
    await set('puntos', puntos, almacen);
  });
}

/** Cantidad de elementos pendientes de enviar del usuario actual del teléfono. */
export async function pendientes() {
  const deUsuario = esDe(usuarioDelDispositivo());
  const [ops, puntos] = await Promise.all([leerOps(), leerPuntos()]);
  return ops.filter(deUsuario).length + puntos.filter(deUsuario).length;
}

/** Resultado de un intento de envío. */
type Resultado = 'ok' | 'reintentar' | 'descartar' | 'sin-sesion';

/** Clasifica la respuesta de la API. */
function clasificar(status: number): Resultado {
  if (status >= 200 && status < 300) return 'ok';
  if (status === 401) return 'sin-sesion';
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) return 'descartar';
  return 'reintentar';
}

let procesando = false;

/**
 * Envía todo lo pendiente del usuario actual del teléfono. Si ya hay un envío en curso, no hace
 * nada.
 *
 * @returns true si la cola de ese usuario quedó vacía.
 */
export async function procesarCola(): Promise<boolean> {
  if (procesando) return false;
  procesando = true;
  const deUsuario = esDe(usuarioDelDispositivo());
  try {
    // 1. Operaciones, en orden.
    for (;;) {
      const op = (await leerOps()).find(deUsuario);
      if (!op) break;
      let resultado: Resultado;
      try {
        resultado = clasificar((await enviarApi(op.metodo, op.ruta, op.cuerpo)).status);
      } catch {
        resultado = 'reintentar';
      }
      if (resultado === 'reintentar' || resultado === 'sin-sesion') return false;
      if (resultado === 'descartar') console.warn('Operación descartada por la API', op.ruta);
      await enSerie(async () =>
        set(
          'ops',
          (await leerOps()).filter((o) => o.id !== op.id),
          almacen,
        ),
      );
    }

    // 2. Puntos, por lotes.
    for (;;) {
      const lote = (await leerPuntos()).filter(deUsuario).slice(0, LOTE_MAXIMO);
      if (lote.length === 0) break;
      let resultado: Resultado;
      try {
        const puntos = lote.map(({ uid: _uid, ...punto }) => punto);
        resultado = clasificar((await enviarApi('POST', '/work/locations/batch', { points: puntos })).status);
      } catch {
        resultado = 'reintentar';
      }
      if (resultado === 'reintentar' || resultado === 'sin-sesion') return false;
      const enviados = new Set(lote.map((p) => p.clientId));
      await enSerie(async () =>
        set(
          'puntos',
          (await leerPuntos()).filter((p) => !enviados.has(p.clientId)),
          almacen,
        ),
      );
    }
    return true;
  } finally {
    procesando = false;
  }
}
