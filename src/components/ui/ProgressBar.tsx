/**
 * Barra de progreso animada (scaleX desde 0). El color cambia según el tono indicado.
 */
import { m } from 'motion/react';
import { cn } from '@/lib/cn';
import { curva } from '../motion/variants';

/** Tonos disponibles. `auto` pasa de acento a alerta (≥ 80 %) y a peligro (≥ 100 %). */
export type TonoProgreso = 'acento' | 'gasto' | 'alerta' | 'peligro' | 'auto';

const colores: Record<Exclude<TonoProgreso, 'auto'>, string> = {
  acento: 'bg-acento',
  gasto: 'bg-gasto',
  alerta: 'bg-alerta',
  peligro: 'bg-peligro',
};

/** Resuelve el tono `auto` según el porcentaje. */
function tonoAutomatico(porcentaje: number): Exclude<TonoProgreso, 'auto'> {
  if (porcentaje >= 100) return 'peligro';
  if (porcentaje >= 80) return 'alerta';
  return 'acento';
}

interface ProgressBarProps {
  /** Porcentaje 0–100 (se limita a ese rango al dibujar). */
  porcentaje: number;
  tono?: TonoProgreso;
  etiqueta: string;
  className?: string;
}

/**
 * Barra accesible (role="progressbar") que se llena con una animación suave.
 */
export function ProgressBar({ porcentaje, tono = 'acento', etiqueta, className }: ProgressBarProps) {
  const valor = Math.max(0, Math.min(100, porcentaje));
  const color = colores[tono === 'auto' ? tonoAutomatico(porcentaje) : tono];

  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(valor)}
      className={cn('h-2 overflow-hidden rounded-full bg-borde', className)}
    >
      <m.div
        className={cn('h-full origin-left rounded-full', color)}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: valor / 100 }}
        transition={{ duration: 0.6, ease: curva.salida }}
      />
    </div>
  );
}
