/**
 * Instalación de la PWA en la pantalla de inicio.
 *
 * Chrome/Edge (Android y escritorio) disparan `beforeinstallprompt` cuando la app es instalable;
 * hay que guardar ese evento apenas llega (puede ocurrir antes de que React monte la página que
 * muestra el botón) y llamar a `prompt()` después, tras un toque del usuario. Safari en iPhone no
 * tiene ese evento: allí se muestran los pasos "Compartir → Agregar a inicio".
 *
 * `iniciarCapturaInstalacion()` se llama una vez en `main.tsx`; los componentes leen el estado
 * con `useInstalacion()`.
 */
import { useSyncExternalStore } from 'react';

/** Evento no estándar de Chromium para ofrecer la instalación. */
interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Cómo se puede instalar la app en este navegador:
 * - `instalada`: ya se abrió como app (no se muestra nada).
 * - `disponible`: el navegador ofreció instalarla; el botón abre su diálogo.
 * - `ios`: Safari en iPhone/iPad; solo se pueden mostrar los pasos manuales.
 * - `manual`: no hubo oferta (navegador sin soporte, o ya instalada y abierta en una pestaña);
 *   se indica el menú del navegador.
 */
export type ModoInstalacion = 'instalada' | 'disponible' | 'ios' | 'manual';

/**
 * Decide el modo de instalación a partir de lo que se sabe del navegador (lógica pura).
 *
 * @param entorno `instalada`: se ejecuta como app; `ios`: es iPhone/iPad; `hayOferta`: llegó
 *   `beforeinstallprompt` y aún no se usó.
 */
export function modoInstalacion(entorno: { instalada: boolean; ios: boolean; hayOferta: boolean }): ModoInstalacion {
  if (entorno.instalada) return 'instalada';
  if (entorno.hayOferta) return 'disponible';
  if (entorno.ios) return 'ios';
  return 'manual';
}

/** true en iPhone/iPad (incluye iPadOS, que se presenta como Mac con pantalla táctil). */
export function esIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && 'ontouchend' in document)
  );
}

/** true si la app se abrió instalada (pantalla de inicio), no en una pestaña del navegador. */
export function esPwaInstalada(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// --- Estado compartido (store externo mínimo) ----------------------------------------------

/** Oferta de instalación pendiente, o null si no hay. */
let oferta: EventoInstalacion | null = null;
/** true si el usuario instaló la app durante esta sesión (evento `appinstalled`). */
let instaladaAhora = false;
/** Copia inmutable del estado que leen los componentes (debe cambiar de identidad al cambiar). */
let instantanea: ModoInstalacion = 'manual';
const suscriptores = new Set<() => void>();

/** Recalcula el estado y avisa a los componentes suscritos. */
function actualizar() {
  instantanea = modoInstalacion({ instalada: instaladaAhora || esPwaInstalada(), ios: esIos(), hayOferta: !!oferta });
  for (const avisar of suscriptores) avisar();
}

/**
 * Empieza a escuchar la oferta de instalación del navegador. Llamar una sola vez, al arrancar.
 */
export function iniciarCapturaInstalacion() {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault(); // Sin la mini barra automática de Chrome: se usa el botón propio.
    oferta = evento as EventoInstalacion;
    actualizar();
  });
  window.addEventListener('appinstalled', () => {
    oferta = null;
    instaladaAhora = true;
    actualizar();
  });
  actualizar();
}

/**
 * Abre el diálogo de instalación del navegador (debe llamarse desde un toque del usuario).
 *
 * @returns true si el usuario aceptó instalar.
 */
export async function instalarApp(): Promise<boolean> {
  const pendiente = oferta;
  if (!pendiente) return false;
  await pendiente.prompt();
  const { outcome } = await pendiente.userChoice;
  oferta = null; // Cada oferta se puede usar una sola vez.
  actualizar();
  return outcome === 'accepted';
}

/**
 * Modo de instalación actual; el componente se vuelve a dibujar cuando cambia.
 */
export function useInstalacion(): ModoInstalacion {
  return useSyncExternalStore(
    (alCambiar) => {
      suscriptores.add(alCambiar);
      return () => suscriptores.delete(alCambiar);
    },
    () => instantanea,
  );
}
