/**
 * Monto con signo y color según el tipo de movimiento: ingreso (+, lima), gasto (−, naranja),
 * neutro (sin signo). Siempre con cifras tabulares.
 */
import { cn } from '@/lib/cn';
import { formatearDinero } from '@/lib/money';

export type TonoMonto = 'ingreso' | 'gasto' | 'neutro';

interface MoneyProps {
  centavos: number;
  tono?: TonoMonto;
  className?: string;
}

/**
 * Texto de un monto. El signo también diferencia ingreso/gasto (no depende solo del color).
 */
export function Money({ centavos, tono = 'neutro', className }: MoneyProps) {
  const absoluto = formatearDinero(Math.abs(centavos));
  const texto = tono === 'ingreso' ? `+${absoluto}` : tono === 'gasto' ? `−${absoluto}` : formatearDinero(centavos);
  return (
    <span
      className={cn(
        'cifras whitespace-nowrap font-semibold',
        tono === 'ingreso' && 'text-acento',
        tono === 'gasto' && 'text-gasto',
        className,
      )}
    >
      {texto}
    </span>
  );
}
