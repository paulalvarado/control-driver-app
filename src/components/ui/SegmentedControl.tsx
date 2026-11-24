/**
 * Control segmentado (2–4 opciones) con indicador que se desliza entre opciones.
 */
import { m } from 'motion/react';
import { useId } from 'react';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

interface SegmentedControlProps<T extends string> {
  opciones: readonly { valor: T; etiqueta: string }[];
  valor: T;
  onChange: (valor: T) => void;
  /** Nombre accesible del grupo. */
  etiqueta: string;
  className?: string;
}

/**
 * Grupo de botones excluyentes. Cada instancia usa su propio `layoutId` para que los indicadores
 * de distintos controles no se mezclen.
 */
export function SegmentedControl<T extends string>({
  opciones,
  valor,
  onChange,
  etiqueta,
  className,
}: SegmentedControlProps<T>) {
  const idIndicador = useId();

  return (
    <fieldset className={cn('flex gap-1 rounded-2xl border border-borde bg-fondo p-1', className)}>
      <legend className="sr-only">{etiqueta}</legend>
      {opciones.map((opcion) => {
        const activo = opcion.valor === valor;
        return (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={activo}
            onClick={() => onChange(opcion.valor)}
            className={cn(
              'relative h-10 flex-1 rounded-xl px-2 font-medium text-sm transition-colors',
              activo ? 'text-acento-tinta' : 'text-apagado hover:text-texto',
            )}
          >
            {activo && (
              <m.span
                layoutId={`segmentado-${idIndicador}`}
                transition={resorte.indicador}
                className="absolute inset-0 rounded-xl bg-acento"
              />
            )}
            <span className="relative">{opcion.etiqueta}</span>
          </button>
        );
      })}
    </fieldset>
  );
}
