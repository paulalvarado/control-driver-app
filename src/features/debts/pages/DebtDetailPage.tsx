/**
 * Detalle de una deuda (`/deudas/:id`): avance, próxima cuota, proyección de término,
 * simulación de abonos extra y lista de pagos.
 */

import { CalendarClock, ChevronLeft, CircleCheck, Pencil, Percent, Receipt, Trash2, TriangleAlert } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { MoneyField } from '@/components/ui/MoneyField';
import { avisar } from '@/components/ui/Toaster';
import { fechaCompacta, fechaLarga } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import { FRECUENCIAS, TIPOS_DEUDA, useAnularPago, useDeuda, useEliminarDeuda, useSimulacion } from '../api';
import { PaymentSheet } from '../components/PaymentSheet';

/**
 * Página de detalle de deuda.
 */
export function DebtDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const deuda = useDeuda(id);
  const eliminar = useEliminarDeuda();
  const anularPago = useAnularPago(id);
  const [pagando, setPagando] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [pagoAAnular, setPagoAAnular] = useState<number | null>(null);
  const [celebrar, setCelebrar] = useState(false);

  if (deuda.isPending) return <ListSkeleton filas={5} />;
  if (deuda.isError) return <ErrorState mensaje={deuda.error.message} onReintentar={() => deuda.refetch()} />;
  const d = deuda.data;
  const debo = d.direction === 'i_owe';
  const p = d.projection;

  return (
    <>
      <Link to="/deudas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Deudas
      </Link>

      <header className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-apagado text-sm">
            {[TIPOS_DEUDA[d.type], d.counterparty, debo ? 'Debo' : 'Me deben'].filter(Boolean).join(' · ')}
          </p>
          <h1 className="font-bold font-display text-[28px] leading-tight">{d.name}</h1>
        </div>
        <div className="flex gap-1">
          <Link
            to={`/deudas/${d.id}/editar`}
            aria-label="Editar deuda"
            className="flex size-10 items-center justify-center rounded-xl text-texto-suave hover:bg-superficie"
          >
            <Pencil className="size-5" />
          </Link>
          <button
            type="button"
            aria-label="Eliminar deuda"
            onClick={() => setConfirmarEliminar(true)}
            className="flex size-10 items-center justify-center rounded-xl text-peligro-suave hover:bg-peligro/10"
          >
            <Trash2 className="size-5" />
          </button>
        </div>
      </header>

      {/* Avance: anillo + saldo */}
      <section className="mb-6 flex items-center gap-5">
        <AnilloAvance porcentaje={d.percentPaid} />
        <div>
          <p className="text-apagado text-sm">{d.status === 'paid' ? 'Saldada' : 'Saldo pendiente'}</p>
          <AnimatedMoney centavos={d.balanceCents} className="cifras block font-bold text-[34px] leading-none" />
          <p className="mt-1.5 text-apagado text-xs">
            Pagado <Money centavos={d.paidCents} className="font-medium text-texto-suave" /> de{' '}
            <Money centavos={d.originalAmountCents} className="font-medium" />
          </p>
        </div>
      </section>

      <AnimatePresence>
        {(celebrar || d.status === 'paid') && (
          <m.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="mb-6 flex items-center gap-3 rounded-2xl bg-acento p-4 text-acento-tinta"
          >
            <m.span initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.15 }}>
              <CircleCheck className="size-8" aria-hidden="true" />
            </m.span>
            <div>
              <p className="font-bold font-display">¡Deuda saldada!</p>
              <p className="text-sm">
                {d.lastPaymentDate ? `Último pago el ${fechaLarga(d.lastPaymentDate)}.` : 'Sin saldo pendiente.'}
              </p>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {d.status === 'active' && (
        <Button tamano="lg" ancho className="mb-6" onClick={() => setPagando(true)}>
          {debo ? 'Registrar pago' : 'Registrar cobro'}
        </Button>
      )}

      {/* Datos clave */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Dato icono={<CalendarClock className="size-4" />} titulo="Próximo pago">
          {d.nextDueDate ? fechaCompacta(d.nextDueDate) : '—'}
        </Dato>
        <Dato icono={<Receipt className="size-4" />} titulo={`Cuota ${FRECUENCIAS[d.frequency].toLowerCase()}`}>
          {d.installmentCents ? <Money centavos={d.installmentCents} /> : '—'}
        </Dato>
        <Dato icono={<CircleCheck className="size-4" />} titulo="Cuotas pagadas">
          {d.installmentsPaid}
          {d.totalInstallments ? ` de ${d.totalInstallments}` : ''}
        </Dato>
        <Dato icono={<Percent className="size-4" />} titulo="Tasa anual">
          {d.annualInterestRateBp !== null
            ? `${(d.annualInterestRateBp / 100).toLocaleString('es-US')} %`
            : 'Sin interés'}
        </Dato>
      </div>

      {/* Proyección */}
      {d.status === 'active' && (
        <section className="mb-6 flex flex-col gap-3">
          <SectionTitle>Proyección</SectionTitle>
          {!p.payable ? (
            <Card className="flex gap-3 border-peligro/40">
              <TriangleAlert className="size-5 shrink-0 text-peligro" aria-hidden="true" />
              <p className="text-sm text-texto-suave">
                Con la cuota actual el interés es mayor que el abono: la deuda no baja. Considera abonar más.
              </p>
            </Card>
          ) : p.remainingInstallments === null ? (
            <Card className="text-sm text-texto-suave">Indica la cuota para estimar cuándo terminarás de pagar.</Card>
          ) : (
            <Card className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-apagado text-xs">Terminas aprox.</p>
                <p className="font-semibold">{p.estimatedEndDate ? fechaCompacta(p.estimatedEndDate) : '—'}</p>
                <p className="text-apagado text-xs">{p.remainingInstallments} cuotas restantes</p>
              </div>
              <div>
                <p className="text-apagado text-xs">Intereses por pagar</p>
                <Money centavos={p.totalInterestCents} className="text-gasto" />
              </div>
            </Card>
          )}
          {p.payable && d.installmentCents && <Simulador idDeuda={d.id} />}
        </section>
      )}

      {/* Pagos */}
      <section className="flex flex-col gap-2">
        <SectionTitle>{debo ? 'Pagos' : 'Cobros'}</SectionTitle>
        {(d.payments ?? []).length === 0 ? (
          <p className="py-3 text-apagado text-sm">Aún no hay {debo ? 'pagos' : 'cobros'} registrados en la app.</p>
        ) : (
          <ul>
            {d.payments?.map((pago) => (
              <li key={pago.id} className="flex items-center gap-3 border-borde border-b py-3 last:border-0">
                <div className="flex-1">
                  <p className="font-medium text-sm">{fechaLarga(pago.date)}</p>
                  <p className="text-apagado text-xs">
                    Capital <Money centavos={pago.principalCents} className="font-normal" />
                    {pago.interestCents > 0 && (
                      <>
                        {' '}
                        · Interés <Money centavos={pago.interestCents} className="font-normal" />
                      </>
                    )}
                    {pago.feesCents > 0 && (
                      <>
                        {' '}
                        · Comisiones <Money centavos={pago.feesCents} className="font-normal" />
                      </>
                    )}
                  </p>
                </div>
                <Money centavos={pago.amountCents} />
                <button
                  type="button"
                  aria-label={`Anular pago del ${fechaLarga(pago.date)}`}
                  onClick={() => setPagoAAnular(pago.id)}
                  className="flex size-9 items-center justify-center rounded-lg text-apagado hover:text-peligro-suave"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <PaymentSheet abierto={pagando} onCerrar={() => setPagando(false)} deuda={d} alSaldar={() => setCelebrar(true)} />
      <ConfirmSheet
        abierto={pagoAAnular !== null}
        onCerrar={() => setPagoAAnular(null)}
        onConfirmar={() =>
          pagoAAnular &&
          anularPago.mutate(pagoAAnular, {
            onSuccess: () => {
              setPagoAAnular(null);
              setCelebrar(false);
              avisar({ mensaje: 'Pago anulado' });
            },
          })
        }
        titulo="¿Anular este pago?"
        descripcion="Se elimina el pago y su movimiento en la cuenta; el saldo de la deuda vuelve a subir."
        etiquetaConfirmar="Anular pago"
        peligro
        cargando={anularPago.isPending}
      />
      <ConfirmSheet
        abierto={confirmarEliminar}
        onCerrar={() => setConfirmarEliminar(false)}
        onConfirmar={() =>
          eliminar.mutate(d.id, {
            onSuccess: () => {
              avisar({ mensaje: 'Deuda eliminada' });
              navigate('/deudas', { replace: true });
            },
          })
        }
        titulo="¿Eliminar la deuda?"
        descripcion="Se oculta la deuda. Los movimientos de sus pagos se conservan en tus cuentas."
        etiquetaConfirmar="Eliminar"
        peligro
        cargando={eliminar.isPending}
      />
    </>
  );
}

/** Tarjeta pequeña de un dato (ícono + título + valor). */
function Dato({ icono, titulo, children }: { icono: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-1 p-3.5">
      <span className="flex items-center gap-1.5 text-apagado text-xs">
        {icono} {titulo}
      </span>
      <span className="cifras font-semibold">{children}</span>
    </Card>
  );
}

/**
 * Anillo de avance (porcentaje pagado) dibujado con un gradiente cónico.
 */
function AnilloAvance({ porcentaje }: { porcentaje: number }) {
  return (
    <m.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      role="img"
      aria-label={`${porcentaje} % pagado`}
      className="flex size-[88px] shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(var(--color-acento) 0 ${porcentaje}%, var(--color-borde) ${porcentaje}% 100%)`,
      }}
    >
      <div className="flex size-[70px] items-center justify-center rounded-full bg-fondo">
        <span className="cifras font-bold text-lg">{porcentaje} %</span>
      </div>
    </m.div>
  );
}

/**
 * "¿Y si abono más?": el usuario escribe un abono extra por periodo y ve cuántas cuotas e
 * intereses se ahorra.
 */
function Simulador({ idDeuda }: { idDeuda: number }) {
  const [texto, setTexto] = useState('');
  const [extra, setExtra] = useState(0);

  // Espera a que deje de escribir antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => setExtra(textoACentavos(texto) ?? 0), 400);
    return () => clearTimeout(t);
  }, [texto]);

  const simulacion = useSimulacion(idDeuda, extra);
  const s = simulacion.data;

  return (
    <Card className="flex flex-col gap-3">
      <p className="font-medium text-sm">¿Y si abono más cada periodo?</p>
      <MoneyField etiqueta="Abono extra por cuota" value={texto} onChange={(e) => setTexto(e.target.value)} />
      {extra > 0 && s && (
        <m.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-texto-suave">
          {s.installmentsSaved ? (
            <>
              Terminarías{' '}
              <strong className="text-acento">
                {s.installmentsSaved} {s.installmentsSaved === 1 ? 'cuota' : 'cuotas'} antes
              </strong>
              {s.withExtra.estimatedEndDate && ` (${fechaCompacta(s.withExtra.estimatedEndDate)})`} y ahorrarías{' '}
              <Money centavos={s.interestSavedCents} className="text-acento" /> en intereses.
            </>
          ) : (
            'Con ese abono no cambia la cantidad de cuotas.'
          )}
        </m.div>
      )}
    </Card>
  );
}
