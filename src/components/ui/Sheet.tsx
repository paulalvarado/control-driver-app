/**
 * Hoja inferior (bottom sheet). Patrón principal para formularios rápidos en móvil.
 *
 * - Entra con spring desde abajo; se cierra arrastrando la barra superior hacia abajo, tocando
 *   el fondo o con Esc. El arrastre se inicia solo desde la barra para no chocar con el scroll
 *   del contenido.
 * - El contenido largo hace scroll dentro de la hoja (máx. 92 % de la altura visible).
 * - Diálogo modal accesible: role="dialog", aria-modal y foco inicial en la hoja.
 */
import { AnimatePresence, m, type PanInfo, useDragControls } from 'motion/react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

/** Distancia (px) o velocidad (px/s) de arrastre a partir de la cual la hoja se cierra. */
const UMBRAL_DISTANCIA = 120;
const UMBRAL_VELOCIDAD = 500;

interface SheetProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Título visible de la hoja (también nombra el diálogo para lectores de pantalla). */
  titulo: string;
  /** Acción opcional junto al título (p. ej. un botón de eliminar). */
  accionTitulo?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Hoja inferior modal. Se renderiza en un portal sobre `document.body`.
 */
export function Sheet({ abierto, onCerrar, titulo, accionTitulo, children, className }: SheetProps) {
  const idTitulo = useId();
  const refHoja = useRef<HTMLDivElement>(null);
  const controlesArrastre = useDragControls();

  // Esc para cerrar, bloqueo de scroll del fondo y foco inicial mientras está abierta.
  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (evento: KeyboardEvent) => evento.key === 'Escape' && onCerrar();
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', alPresionar);
    refHoja.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      document.removeEventListener('keydown', alPresionar);
    };
  }, [abierto, onCerrar]);

  /** Cierra si el arrastre hacia abajo fue suficientemente largo o rápido. */
  const alSoltar = (_: unknown, info: PanInfo) => {
    if (info.offset.y > UMBRAL_DISTANCIA || info.velocity.y > UMBRAL_VELOCIDAD) onCerrar();
  };

  return createPortal(
    <AnimatePresence>
      {abierto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <m.button
            type="button"
            aria-label="Cerrar"
            tabIndex={-1}
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCerrar}
          />
          <m.div
            ref={refHoja}
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTitulo}
            tabIndex={-1}
            drag="y"
            dragControls={controlesArrastre}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={alSoltar}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={resorte.hoja}
            className={cn(
              'relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[28px] border border-borde-fuerte border-b-0 bg-superficie outline-none',
              className,
            )}
          >
            {/* Zona de arrastre: barra + título */}
            <div
              className="shrink-0 cursor-grab touch-none px-5 pt-3 active:cursor-grabbing"
              onPointerDown={(e) => controlesArrastre.start(e)}
            >
              <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-borde-fuerte" />
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id={idTitulo} className="font-display font-semibold text-lg">
                  {titulo}
                </h2>
                {accionTitulo}
              </div>
            </div>
            <div className="pb-seguro overflow-y-auto overscroll-contain px-5">{children}</div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
