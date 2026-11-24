/**
 * Apertura automática de los tutoriales (sin interfaz; se monta en el AppShell):
 * - Une lo visto en este teléfono con lo visto en la cuenta.
 * - Al entrar por primera vez a una pantalla con tutorial, lo abre (tras un instante para que
 *   la pantalla termine de pintar).
 * - La primera vez que se abre el botón +, explica cada opción.
 * - Nunca con el modo trabajo encendido ni con otra hoja abierta.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useAjustes } from '@/features/settings/api';
import { useTrabajoStore } from '@/features/work/store';
import { useUiStore } from '@/stores/ui.store';
import { hayTourActivo, iniciarTour, sincronizarVistos, tourDeRuta, tourVisto } from '../guide';

/** Espera antes de abrir solo un tutorial (la pantalla anima su entrada y carga datos). */
const ESPERA_MS = 1100;

/**
 * Componente sin interfaz.
 */
export function GuideRuntime() {
  const { pathname } = useLocation();
  const ajustes = useAjustes();
  const trabajando = useTrabajoStore((s) => Boolean(s.jornada));
  const accionesAbiertas = useUiStore((s) => s.accionesAbiertas);
  const listos = Boolean(ajustes.data);

  // Lo visto en la cuenta (otros dispositivos) + lo visto aquí.
  useEffect(() => {
    if (ajustes.data) sincronizarVistos(ajustes.data.tutorialsSeen ?? []);
  }, [ajustes.data]);

  // Tutorial de la pantalla, la primera vez.
  useEffect(() => {
    const tour = tourDeRuta(pathname);
    if (!tour?.automatico || trabajando || !listos || tourVisto(tour.id)) return;
    const id = window.setTimeout(() => {
      const ui = useUiStore.getState();
      if (ui.altaRapidaAbierta || ui.accionesAbiertas || ui.hojaGlobal || hayTourActivo()) return;
      void iniciarTour(tour.id);
    }, ESPERA_MS);
    return () => window.clearTimeout(id);
  }, [pathname, trabajando, listos]);

  // Botón + la primera vez.
  useEffect(() => {
    if (!accionesAbiertas || trabajando || !listos || tourVisto('acciones') || hayTourActivo()) return;
    const id = window.setTimeout(() => void iniciarTour('acciones'), 500);
    return () => window.clearTimeout(id);
  }, [accionesAbiertas, trabajando, listos]);

  return null;
}
