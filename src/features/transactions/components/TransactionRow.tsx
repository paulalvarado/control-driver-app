/**
 * Fila de un movimiento: ícono de categoría, descripción, detalle y monto con signo.
 */
import { ArrowLeftRight } from 'lucide-react';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { Money } from '@/components/shared/Money';
import type { Movimiento } from '../api';

interface TransactionRowProps {
  movimiento: Movimiento;
  onPulsar?: (movimiento: Movimiento) => void;
}

/** Texto principal: la descripción o, si no hay, la categoría / "Transferencia". */
function titulo(m: Movimiento) {
  return m.description || m.categoryName || (m.type === 'transfer' ? 'Transferencia' : 'Movimiento');
}

/** Texto secundario: categoría · cuenta, o "Banco → Efectivo" en transferencias. */
function detalle(m: Movimiento) {
  if (m.type === 'transfer') return `${m.accountName} → ${m.toAccountName ?? '¿?'}`;
  return [m.description ? m.categoryName : null, m.accountName].filter(Boolean).join(' · ');
}

/**
 * Fila pulsable (botón) si se pasa `onPulsar`; si no, solo informativa.
 */
export function TransactionRow({ movimiento, onPulsar }: TransactionRowProps) {
  const contenido = (
    <>
      {movimiento.type === 'transfer' ? (
        <span
          aria-hidden="true"
          className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-superficie-2 text-texto-suave"
        >
          <ArrowLeftRight className="size-5" />
        </span>
      ) : (
        <CategoryIcon icono={movimiento.categoryIcon} color={movimiento.categoryColor} />
      )}
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="truncate font-medium text-[15px]">{titulo(movimiento)}</span>
        <span className="truncate text-apagado text-xs">{detalle(movimiento)}</span>
      </span>
      <Money
        centavos={movimiento.amountCents}
        tono={movimiento.type === 'income' ? 'ingreso' : movimiento.type === 'expense' ? 'gasto' : 'neutro'}
        className="text-[15px]"
      />
    </>
  );

  if (!onPulsar) return <div className="flex items-center gap-3 py-2.5">{contenido}</div>;
  return (
    <button
      type="button"
      onClick={() => onPulsar(movimiento)}
      className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-superficie active:bg-superficie"
    >
      {contenido}
    </button>
  );
}
