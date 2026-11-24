/**
 * Interruptor (switch) accesible con la perilla animada por spring.
 */
import { m } from 'motion/react';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

interface SwitchProps {
  activo: boolean;
  onCambiar: (activo: boolean) => void;
  /** Nombre accesible (si no hay una etiqueta visible asociada). */
  etiqueta: string;
  deshabilitado?: boolean;
}

/**
 * Botón con role="switch"; se alterna con clic, Enter o Espacio.
 */
export function Switch({ activo, onCambiar, etiqueta, deshabilitado = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      disabled={deshabilitado}
      onClick={() => onCambiar(!activo)}
      className={cn(
        'flex h-8 w-[52px] shrink-0 items-center rounded-full p-[3px] transition-colors disabled:opacity-50',
        activo ? 'justify-end bg-acento' : 'justify-start bg-borde-fuerte',
      )}
    >
      <m.span
        layout
        transition={resorte.indicador}
        className={cn('size-[26px] rounded-full', activo ? 'bg-acento-tinta' : 'bg-apagado')}
      />
    </button>
  );
}
