/**
 * Avisos breves (toasts) con acción opcional, por ejemplo "Gasto eliminado · Deshacer".
 * Se muestran sobre la barra inferior y desaparecen solos.
 */

import { Check, CircleAlert } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { create } from 'zustand';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

/** Tiempo visible por defecto (ms). */
const DURACION_MS = 4500;

interface Aviso {
  id: number;
  mensaje: string;
  tipo: 'exito' | 'error';
  accion?: { etiqueta: string; alPulsar: () => void };
}

interface EstadoAvisos {
  avisos: Aviso[];
  mostrar: (aviso: Omit<Aviso, 'id' | 'tipo'> & { tipo?: Aviso['tipo']; duracionMs?: number }) => void;
  cerrar: (id: number) => void;
}

let siguienteId = 1;

/** Store de avisos. Usar `avisar(...)` desde cualquier parte de la app. */
export const useAvisos = create<EstadoAvisos>((set, get) => ({
  avisos: [],
  mostrar: ({ duracionMs = DURACION_MS, tipo = 'exito', ...aviso }) => {
    const id = siguienteId++;
    // Máximo 2 avisos a la vez: el más viejo sale.
    set((s) => ({ avisos: [...s.avisos.slice(-1), { id, tipo, ...aviso }] }));
    setTimeout(() => get().cerrar(id), duracionMs);
  },
  cerrar: (id) => set((s) => ({ avisos: s.avisos.filter((a) => a.id !== id) })),
}));

/** Atajo para mostrar un aviso sin usar el hook. */
export const avisar = (aviso: Parameters<EstadoAvisos['mostrar']>[0]) => useAvisos.getState().mostrar(aviso);

/**
 * Contenedor de avisos. Se monta una vez en la app.
 */
export function Toaster() {
  const { avisos, cerrar } = useAvisos();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[104px] z-[60] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence>
        {avisos.map((aviso) => (
          <m.div
            key={aviso.id}
            layout
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, transition: { duration: 0.15 } }}
            transition={resorte.hoja}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-texto py-2.5 pr-2.5 pl-4 text-fondo shadow-xl"
          >
            {aviso.tipo === 'exito' ? (
              <Check className="size-[18px] shrink-0 text-[#3f6212]" aria-hidden="true" />
            ) : (
              <CircleAlert className="size-[18px] shrink-0 text-peligro" aria-hidden="true" />
            )}
            <span className="flex-1 font-medium text-sm">{aviso.mensaje}</span>
            {aviso.accion && (
              <button
                type="button"
                onClick={() => {
                  aviso.accion?.alPulsar();
                  cerrar(aviso.id);
                }}
                className={cn('h-9 rounded-xl bg-fondo px-3.5 font-semibold text-[13px] text-texto')}
              >
                {aviso.accion.etiqueta}
              </button>
            )}
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
