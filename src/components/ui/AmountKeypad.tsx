/**
 * Teclado numérico propio para montos (sin abrir el teclado del sistema): cifra grande arriba y
 * teclas con `whileTap`. Trabaja con TEXTO ("12.5"); la conversión a centavos la hace quien lo usa.
 */
import { Delete } from 'lucide-react';
import { m } from 'motion/react';
import { aplicarTecla, formatearMontoEnEdicion, TECLAS, type Tecla } from '@/features/transactions/lib/amount-input';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

/** Nombre accesible de cada tecla. */
function etiquetaTecla(tecla: Tecla) {
  if (tecla === 'borrar') return 'Borrar';
  if (tecla === '.') return 'Punto decimal';
  return tecla;
}

interface AmountKeypadProps {
  valor: string;
  onCambiar: (valor: string) => void;
  /** Etiqueta accesible de la cifra (p. ej. "Tarifa cobrada"). */
  etiqueta: string;
}

/**
 * Cifra + teclado de 3 columnas.
 */
export function AmountKeypad({ valor, onCambiar, etiqueta }: AmountKeypadProps) {
  return (
    <div className="flex flex-col gap-4">
      <output
        aria-label={etiqueta}
        aria-live="polite"
        className={cn(
          'cifras block text-center font-bold text-[48px] leading-none tracking-tight',
          !valor && 'text-apagado',
        )}
      >
        {formatearMontoEnEdicion(valor)}
      </output>
      <div className="grid grid-cols-3 gap-2">
        {TECLAS.map((tecla) => (
          <m.button
            key={tecla}
            type="button"
            aria-label={etiquetaTecla(tecla)}
            whileTap={{ scale: 0.9 }}
            transition={resorte.presion}
            onClick={() => onCambiar(aplicarTecla(valor, tecla))}
            className="cifras flex h-14 items-center justify-center rounded-full bg-superficie-2 font-semibold text-xl"
          >
            {tecla === 'borrar' ? <Delete className="size-5" aria-hidden="true" /> : tecla}
          </m.button>
        ))}
      </div>
    </div>
  );
}
