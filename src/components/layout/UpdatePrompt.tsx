/**
 * Aviso de nueva versión de la PWA. Con `registerType: 'prompt'` la app no se recarga sola
 * (podría interrumpir un registro); el usuario decide cuándo actualizar.
 */

import { useRegisterSW } from 'virtual:pwa-register/react';
import { AnimatePresence, m } from 'motion/react';
import { resorte } from '../motion/variants';
import { Button } from '../ui/Button';

/** Revisa si hay una versión nueva cada hora mientras la app está abierta. */
const INTERVALO_REVISION_MS = 60 * 60 * 1000;

/**
 * Registra el service worker y muestra un toast cuando hay una actualización lista.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [hayActualizacion, setHayActualizacion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (registro) setInterval(() => registro.update(), INTERVALO_REVISION_MS);
    },
  });

  return (
    <AnimatePresence>
      {hayActualizacion && (
        <m.div
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={resorte.hoja}
          className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-borde-fuerte bg-superficie-2 p-3 pl-4 shadow-xl"
        >
          <p className="flex-1 text-sm">Hay una nueva versión disponible.</p>
          <Button variante="fantasma" onClick={() => setHayActualizacion(false)}>
            Luego
          </Button>
          <Button onClick={() => updateServiceWorker(true)}>Actualizar</Button>
        </m.div>
      )}
    </AnimatePresence>
  );
}
