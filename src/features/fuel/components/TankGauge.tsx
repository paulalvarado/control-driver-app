/**
 * Indicador del tanque: barra vertical que se llena con `scaleY` (spring) y cambia a color de
 * alerta por debajo de ¼. Al repostar, "sube" animada hasta el nuevo nivel.
 */
import { m } from 'motion/react';
import { cn } from '@/lib/cn';

interface TankGaugeProps {
  /** Porcentaje 0–100 o null si se desconoce. */
  porcentaje: number | null;
  className?: string;
}

/**
 * Tanque con marcas de ¼, ½ y ¾.
 */
export function TankGauge({ porcentaje, className }: TankGaugeProps) {
  const valor = Math.max(0, Math.min(100, porcentaje ?? 0));
  const bajo = porcentaje !== null && valor < 25;
  return (
    // biome-ignore lint/a11y/useSemanticElements: <meter> no permite el dibujo animado del tanque; se usa role="meter" con sus atributos ARIA.
    <div
      role="meter"
      aria-label="Nivel estimado del tanque"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentaje ?? undefined}
      aria-valuetext={porcentaje === null ? 'Desconocido' : `${valor} %`}
      className={cn(
        'relative h-32 w-14 overflow-hidden rounded-2xl border-2 border-borde-fuerte bg-superficie-2',
        className,
      )}
    >
      <m.div
        className={cn('absolute inset-x-0 bottom-0 h-full origin-bottom', bajo ? 'bg-alerta' : 'bg-acento')}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: valor / 100 }}
        transition={{ type: 'spring', stiffness: 90, damping: 16 }}
      />
      {[25, 50, 75].map((marca) => (
        <span
          key={marca}
          aria-hidden="true"
          className="absolute inset-x-2 border-fondo/40 border-t"
          style={{ bottom: `${marca}%` }}
        />
      ))}
    </div>
  );
}
