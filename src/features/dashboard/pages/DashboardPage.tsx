/**
 * Inicio (dashboard). Responde de un vistazo: ¿cuánto me falta para la meta de hoy?, ¿cuánto
 * gané de verdad hoy? y ¿cuánto tengo en efectivo y en la billetera de inDriver?
 * Los datos vienen de `GET /dashboard`.
 */
import { ArrowDownLeft, ArrowUpRight, Banknote, Plus, Receipt, Smartphone, Target, Utensils } from 'lucide-react';
import { m } from 'motion/react';
import { Link } from 'react-router';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCuentas } from '@/features/accounts/api';
import { useSesion } from '@/features/auth/api';
import { GoalRings } from '@/features/goals/components/GoalRings';
import { TransactionRow } from '@/features/transactions/components/TransactionRow';
import { cn } from '@/lib/cn';
import { fechaCorta, nombreMes, saludo } from '@/lib/dates';
import { useUiStore } from '@/stores/ui.store';
import { type Dashboard, useDashboard } from '../api';

/**
 * Página de inicio con aparición escalonada de sus bloques.
 */
export function DashboardPage() {
  const { data: sesion } = useSesion();
  const dashboard = useDashboard();
  const cuentas = useCuentas();
  const abrirAltaRapida = useUiStore((s) => s.abrirAltaRapida);
  const editarMovimiento = useUiStore((s) => s.editarMovimiento);
  const datos = dashboard.data;
  const billetera = cuentas.data?.find((c) => c.type === 'platform_wallet');

  return (
    <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-6">
      {/* Encabezado: avatar y saludo */}
      <m.header variants={variantesElemento} className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full border border-borde-fuerte bg-superficie-2 font-bold font-display text-acento">
          {sesion?.username.charAt(0).toUpperCase() ?? 'A'}
        </span>
        <div>
          <p className="text-apagado text-xs">{fechaCorta()}</p>
          <h1 className="font-semibold">{saludo()}</h1>
        </div>
      </m.header>

      {dashboard.isError && <ErrorState mensaje={dashboard.error.message} onReintentar={() => dashboard.refetch()} />}

      {/* Anillos de metas */}
      <m.section variants={variantesElemento} aria-label="Metas">
        {datos ? (
          <>
            <GoalRings metas={datos.goals} />
            {!datos.goals.hasGoal && (
              <Link
                to="/metas"
                className="mt-4 flex items-center justify-center gap-2 font-semibold text-acento text-sm"
              >
                <Target className="size-4" aria-hidden="true" /> Definir la meta del mes
              </Link>
            )}
          </>
        ) : (
          <Skeleton className="mx-auto size-[232px] rounded-full" />
        )}
      </m.section>

      {/* Ganancia de hoy */}
      <m.div variants={variantesElemento}>
        <GananciaHoy datos={datos} />
      </m.div>

      {/* Saldos y accesos rápidos */}
      <m.section variants={variantesElemento} className="grid grid-cols-2 gap-3" aria-label="Saldos">
        <Link to="/cuentas" className="flex flex-col gap-1 rounded-[18px] border border-borde bg-superficie p-3.5">
          <span className="flex items-center gap-1.5 text-apagado text-xs">
            <Banknote className="size-3.5" aria-hidden="true" /> Efectivo
          </span>
          {datos ? (
            <AnimatedMoney centavos={datos.cashCents} className="cifras font-bold text-lg" />
          ) : (
            <Skeleton className="h-6 w-20" />
          )}
        </Link>
        <Link
          to={billetera ? `/cuentas/${billetera.id}` : '/cuentas'}
          className="flex flex-col gap-1 rounded-[18px] border border-borde bg-superficie p-3.5"
        >
          <span className="flex items-center gap-1.5 text-apagado text-xs">
            <Smartphone className="size-3.5" aria-hidden="true" /> Saldo inDriver
          </span>
          {datos ? (
            <AnimatedMoney
              centavos={datos.platformWalletCents}
              className={cn('cifras font-bold text-lg', datos.platformWalletCents <= 0 && 'text-alerta')}
            />
          ) : (
            <Skeleton className="h-6 w-20" />
          )}
        </Link>
        {billetera && (
          <Button
            variante="secundario"
            className="col-span-2"
            icono={<Plus className="size-4" aria-hidden="true" />}
            onClick={() => abrirAltaRapida('transfer', { toAccountId: billetera.id, description: 'Recarga inDriver' })}
          >
            Recargar saldo de inDriver
          </Button>
        )}
      </m.section>

      {/* Mes */}
      <m.div variants={variantesElemento}>
        <ResumenMes datos={datos} />
      </m.div>

      {/* Últimos movimientos */}
      <m.section variants={variantesElemento} className="flex flex-col gap-2">
        <SectionTitle
          accion={
            <Link to="/movimientos" className="font-medium text-acento text-sm">
              Ver todo
            </Link>
          }
        >
          Últimos movimientos
        </SectionTitle>
        {!datos ? (
          <ListSkeleton filas={3} />
        ) : datos.recentTransactions.length === 0 ? (
          <EmptyState
            icono={Receipt}
            titulo="Aún no hay movimientos"
            descripcion="Registra tu primer viaje, gasto de gasolina o comida con el botón +."
            accion={
              <Button
                variante="secundario"
                icono={<Plus className="size-4" />}
                onClick={() => abrirAltaRapida('income')}
              >
                Registrar ingreso
              </Button>
            }
          />
        ) : (
          <div>
            {datos.recentTransactions.map((mov) => (
              <TransactionRow key={mov.id} movimiento={mov} onPulsar={editarMovimiento} />
            ))}
          </div>
        )}
      </m.section>
    </m.div>
  );
}

/**
 * Tarjeta lima con la ganancia neta de hoy (lo único que cuenta para la meta) y su desglose.
 * Los gastos personales se muestran aparte porque no cambian la ganancia.
 */
function GananciaHoy({ datos }: { datos: Dashboard | undefined }) {
  const t = datos?.todayTotals;
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-acento p-5 text-acento-tinta" aria-label="Ganancia de hoy">
      <div>
        <p className="font-semibold text-xs">Ganancia neta de hoy</p>
        {t ? (
          <AnimatedMoney centavos={t.netCents} className="cifras block font-bold text-[40px] leading-tight" />
        ) : (
          <Skeleton className="mt-1 h-10 w-40 bg-acento-tinta/15" />
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="flex items-center gap-1 font-medium text-xs">
            <ArrowDownLeft className="size-3.5" aria-hidden="true" /> Ingresos del trabajo
          </p>
          <AnimatedMoney centavos={t?.workIncomeCents ?? 0} className="cifras font-bold text-lg" />
        </div>
        <div>
          <p className="flex items-center gap-1 font-medium text-xs">
            <ArrowUpRight className="size-3.5" aria-hidden="true" /> Gastos del trabajo
          </p>
          <AnimatedMoney centavos={t?.workExpenseCents ?? 0} className="cifras font-bold text-lg" />
        </div>
      </div>
      {!!t?.personalExpenseCents && (
        <p className="flex items-center gap-1.5 border-acento-tinta/15 border-t pt-3 font-medium text-xs">
          <Utensils className="size-3.5" aria-hidden="true" />
          Gastos personales hoy: <Money centavos={t.personalExpenseCents} className="font-bold" /> (no restan a la
          ganancia)
        </p>
      )}
    </section>
  );
}

/** Ganancia neta del mes contra la meta mensual. */
function ResumenMes({ datos }: { datos: Dashboard | undefined }) {
  const mes = datos?.goals.month;
  const t = datos?.monthTotals;
  const porcentaje = mes && mes.targetCents > 0 ? (mes.achievedCents / mes.targetCents) * 100 : 0;

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-borde bg-superficie p-4" aria-label="Mes">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-bold font-display">{nombreMes()}</h2>
        {mes && mes.targetCents > 0 && (
          <p className="text-apagado text-xs">
            Meta <Money centavos={mes.targetCents} className="font-medium text-texto-suave" />
          </p>
        )}
      </div>
      {t ? (
        <AnimatedMoney centavos={t.netCents} className="cifras font-bold text-[26px] leading-none" />
      ) : (
        <Skeleton className="h-7 w-32" />
      )}
      {mes && mes.targetCents > 0 && <ProgressBar porcentaje={porcentaje} etiqueta="Avance de la meta del mes" />}
      {t && (
        <p className="text-apagado text-xs">
          Ingresos <Money centavos={t.workIncomeCents} className="text-texto-suave" /> · Gastos del trabajo{' '}
          <Money centavos={t.workExpenseCents} className="text-texto-suave" /> · Personales{' '}
          <Money centavos={t.personalExpenseCents} className="text-texto-suave" />
        </p>
      )}
    </section>
  );
}
