/**
 * Tarjeta de una cuenta en la lista: ícono por tipo, nombre, saldo y, en tarjetas de crédito,
 * el uso respecto al límite.
 */
import { Link } from 'react-router';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { Money } from '@/components/shared/Money';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { type Cuenta, TIPOS_CUENTA } from '../api';

/**
 * Enlace al detalle de la cuenta.
 */
export function AccountCard({ cuenta }: { cuenta: Cuenta }) {
  const esTarjeta = cuenta.type === 'credit_card';
  const usado = esTarjeta ? Math.max(0, -cuenta.balanceCents) : 0;
  const porcentajeUso = esTarjeta && cuenta.creditLimitCents ? (usado / cuenta.creditLimitCents) * 100 : 0;

  return (
    <Link
      to={`/cuentas/${cuenta.id}`}
      className="flex flex-col gap-3 rounded-[20px] border border-borde bg-superficie p-4 transition-colors hover:border-borde-fuerte"
    >
      <div className="flex items-center gap-3">
        <CategoryIcon icono={cuenta.icon ?? TIPOS_CUENTA[cuenta.type].icono} color={cuenta.color} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{cuenta.name}</p>
          <p className="text-apagado text-xs">
            {TIPOS_CUENTA[cuenta.type].etiqueta}
            {cuenta.archived && ' · Archivada'}
            {!cuenta.includeInTotal && !cuenta.archived && ' · Fuera del total'}
          </p>
        </div>
        {esTarjeta ? (
          <div className="text-right">
            <Money centavos={usado} className="block text-gasto" />
            <span className="text-[11px] text-apagado">usado</span>
          </div>
        ) : (
          <Money centavos={cuenta.balanceCents} className={cuenta.balanceCents < 0 ? 'text-peligro' : ''} />
        )}
      </div>
      {esTarjeta && cuenta.creditLimitCents && (
        <div className="flex flex-col gap-1.5">
          <ProgressBar porcentaje={porcentajeUso} tono="auto" etiqueta={`Uso de ${cuenta.name}`} />
          <p className="text-[11px] text-apagado">
            Disponible <Money centavos={cuenta.creditLimitCents - usado} className="font-medium text-texto-suave" /> de{' '}
            <Money centavos={cuenta.creditLimitCents} className="font-medium" />
          </p>
        </div>
      )}
    </Link>
  );
}
