/**
 * Deudas: lo que debo y lo que me deben, con saldo pendiente, avance y próxima cuota.
 */

import { CreditCard, Plus } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';
import { fechaCompacta } from '@/lib/dates';
import { type Deuda, type DireccionDeuda, TIPOS_DEUDA, useDeudas } from '../api';

const DIRECCIONES = [
  { valor: 'i_owe', etiqueta: 'Debo' },
  { valor: 'owed_to_me', etiqueta: 'Me deben' },
] as const;

/**
 * Página de deudas.
 */
export function DebtsPage() {
  const [direccion, setDireccion] = useState<DireccionDeuda>('i_owe');
  const [verCerradas, setVerCerradas] = useState(false);
  const deudas = useDeudas();

  const delaDireccion = (deudas.data ?? []).filter((d) => d.direction === direccion);
  const activas = delaDireccion.filter((d) => d.status === 'active');
  const cerradas = delaDireccion.filter((d) => d.status !== 'active');
  const total = activas.reduce((s, d) => s + d.balanceCents, 0);

  return (
    <>
      <PageHeader
        titulo="Deudas"
        subtitulo="Préstamos, tarjetas y cuentas por cobrar"
        acciones={
          <Link
            to="/deudas/nueva"
            data-tour="deudas-nueva"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-acento px-4 font-semibold text-acento-tinta text-sm"
          >
            <Plus className="size-4" aria-hidden="true" /> Nueva
          </Link>
        }
      />
      <div data-tour="deudas-tipo">
        <SegmentedControl etiqueta="Tipo de deuda" opciones={DIRECCIONES} valor={direccion} onChange={setDireccion} />
      </div>

      {deudas.isPending ? (
        <div className="mt-6">
          <ListSkeleton filas={3} />
        </div>
      ) : deudas.isError ? (
        <div className="mt-6">
          <ErrorState mensaje={deudas.error.message} onReintentar={() => deudas.refetch()} />
        </div>
      ) : (
        <m.div
          key={direccion}
          variants={variantesEscalonadas}
          initial="inicial"
          animate="visible"
          className="mt-6 flex flex-col gap-3"
          data-tour="deudas-lista"
        >
          <m.div variants={variantesElemento} className="mb-1">
            <p className="text-apagado text-sm">{direccion === 'i_owe' ? 'Total que debes' : 'Total que te deben'}</p>
            <AnimatedMoney
              centavos={total}
              className={cn('cifras font-bold text-4xl tracking-tight', direccion === 'owed_to_me' && 'text-acento')}
            />
          </m.div>

          {activas.length === 0 && (
            <EmptyState
              icono={CreditCard}
              titulo={direccion === 'i_owe' ? 'Sin deudas activas' : 'Nadie te debe'}
              descripcion="Registra deudas nuevas o las que empezaste hace tiempo: solo necesitas el saldo de hoy."
            />
          )}
          {activas.map((d) => (
            <m.div key={d.id} variants={variantesElemento}>
              <TarjetaDeuda deuda={d} />
            </m.div>
          ))}

          {cerradas.length > 0 && (
            <>
              <Button variante="fantasma" onClick={() => setVerCerradas((v) => !v)}>
                {verCerradas ? 'Ocultar' : 'Ver'} pagadas y canceladas ({cerradas.length})
              </Button>
              {verCerradas && cerradas.map((d) => <TarjetaDeuda key={d.id} deuda={d} />)}
            </>
          )}
        </m.div>
      )}
    </>
  );
}

/**
 * Tarjeta resumen de una deuda con su avance de pago.
 */
function TarjetaDeuda({ deuda }: { deuda: Deuda }) {
  const urgente = deuda.nextDueDate !== null && deuda.nextDueDate <= sumarDiasHoy(3);

  return (
    <Link
      to={`/deudas/${deuda.id}`}
      className={cn(
        'flex flex-col gap-3 rounded-[20px] border border-borde bg-superficie p-4 transition-colors hover:border-borde-fuerte',
        deuda.status !== 'active' && 'opacity-60',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{deuda.name}</p>
          <p className="text-apagado text-xs">
            {[TIPOS_DEUDA[deuda.type], deuda.counterparty].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="text-right">
          <Money centavos={deuda.balanceCents} className="block text-lg" />
          <span className="text-[11px] text-apagado">
            {deuda.status === 'paid' ? 'Pagada' : deuda.status === 'cancelled' ? 'Cancelada' : 'pendiente'}
          </span>
        </div>
      </div>
      <ProgressBar porcentaje={deuda.percentPaid} etiqueta={`Avance de pago de ${deuda.name}`} />
      <div className="flex justify-between text-apagado text-xs">
        <span>
          {deuda.percentPaid} % pagado
          {deuda.totalInstallments ? ` · ${deuda.installmentsPaid}/${deuda.totalInstallments} cuotas` : ''}
        </span>
        {deuda.nextDueDate && (
          <span className={cn('font-medium', urgente ? 'text-gasto' : 'text-texto-suave')}>
            Próxima: {fechaCompacta(deuda.nextDueDate)}
          </span>
        )}
      </div>
    </Link>
  );
}

/** Fecha de hoy + n días en `YYYY-MM-DD` (hora local). */
function sumarDiasHoy(dias: number) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toLocaleDateString('en-CA');
}
