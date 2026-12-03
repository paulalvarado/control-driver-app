/**
 * Motor de tutoriales guiados (driver.js, mismo patrón que bsolutionsco-app).
 *
 * - Cada pantalla tiene su tutorial (`tours.ts`). Se abre SOLO la primera vez que se visita y
 *   queda recordado en el teléfono y en la cuenta (`settings.tutorials_seen`), así no se repite
 *   en otros dispositivos. Después se repite con el botón «?» de la pantalla o desde
 *   Más → Tutoriales.
 * - Nunca se abre solo con el modo trabajo encendido (se está manejando).
 * - Los elementos se marcan con `data-tour="…"`; si alguno no está en pantalla, el paso se
 *   muestra centrado y la explicación sigue teniendo sentido.
 */
import 'driver.js/dist/driver.css';
import { type Driver, driver } from 'driver.js';
import { api } from '@/lib/api-client';
import { USUARIO_ANTERIOR, usuarioDelDispositivo } from '@/lib/usuario-dispositivo';
import { TOURS, type Tour } from './tours';

/**
 * Clave local de los tutoriales vistos (espejo de la cuenta, sirve sin conexión). Es por usuario:
 * en un teléfono compartido cada cuenta ve sus tutoriales. El usuario 1 conserva la clave de
 * antes del multiusuario.
 */
function claveLocal() {
  const uid = usuarioDelDispositivo();
  return uid === USUARIO_ANTERIOR ? 'cd-tutoriales-vistos' : `cd-tutoriales-vistos:${uid}`;
}

let activo: Driver | null = null;

/** Identificador guardado: cambiar la versión de un tutorial lo vuelve a mostrar una vez. */
export const claveTour = (tour: Pick<Tour, 'id' | 'version'>) => `${tour.id}@${tour.version}`;

/** Tutoriales vistos en este teléfono. */
export function vistosLocales(): string[] {
  try {
    return JSON.parse(localStorage.getItem(claveLocal()) ?? '[]') as string[];
  } catch {
    return [];
  }
}

/** Guarda la lista local. */
function guardarLocal(lista: string[]) {
  try {
    localStorage.setItem(claveLocal(), JSON.stringify([...new Set(lista)]));
  } catch {
    // Sin almacenamiento: no se insiste.
  }
}

/** Envía la lista a la cuenta (si falla, se reintenta al volver a sincronizar). */
async function guardarEnCuenta(lista: string[]) {
  try {
    await api.patch('/settings', { tutorialsSeen: [...new Set(lista)] });
  } catch {
    // Sin conexión: queda en el teléfono.
  }
}

/** Une lo visto en el teléfono con lo visto en la cuenta y sube lo que falte. */
export function sincronizarVistos(enCuenta: string[]) {
  const locales = vistosLocales();
  const union = [...new Set([...locales, ...enCuenta])];
  guardarLocal(union);
  if (union.length !== enCuenta.length) void guardarEnCuenta(union);
}

/** true si el tutorial ya se vio (en esta versión). */
export function tourVisto(id: string) {
  const tour = TOURS.find((t) => t.id === id);
  return tour ? vistosLocales().includes(claveTour(tour)) : true;
}

/** Marca un tutorial como visto (al terminarlo o cerrarlo). */
function marcarVisto(tour: Tour) {
  const lista = [...vistosLocales(), claveTour(tour)];
  guardarLocal(lista);
  void guardarEnCuenta(lista);
}

/** Vuelve a mostrar todos los tutoriales (Más → Tutoriales → Reiniciar). */
export async function reiniciarTutoriales() {
  guardarLocal([]);
  await guardarEnCuenta([]);
}

/** true si hay un tutorial abierto. */
export const hayTourActivo = () => activo !== null;

/** Tutorial asociado a una ruta (para el botón «?» y la apertura automática). */
export function tourDeRuta(pathname: string) {
  return TOURS.find((t) => t.coincide(pathname)) ?? null;
}

/** Espera a que React pinte (para pasos dentro de hojas que se acaban de abrir). */
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Abre un tutorial. Si ya hay uno abierto, lo cierra primero.
 */
export async function iniciarTour(id: string) {
  const tour = TOURS.find((t) => t.id === id);
  if (!tour) return;
  activo?.destroy();
  if (tour.antes) {
    tour.antes();
    await esperar(450);
  }
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const instancia = driver({
    steps: tour.pasos(),
    showProgress: true,
    progressText: '{{current}} de {{total}}',
    nextBtnText: 'Siguiente',
    prevBtnText: 'Anterior',
    doneBtnText: '¡Entendido!',
    popoverClass: 'cd-guia',
    overlayColor: '#05070a',
    overlayOpacity: 0.72,
    stagePadding: 6,
    stageRadius: 18,
    smoothScroll: !reducir,
    animate: !reducir,
    allowClose: true,
    allowKeyboardControl: true,
    onDestroyed: () => {
      marcarVisto(tour);
      tour.despues?.();
      activo = null;
    },
  });
  activo = instancia;
  instancia.drive();
}
