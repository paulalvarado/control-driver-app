/**
 * Centro de notificaciones (`/notificaciones`): historial de avisos, aunque el push no haya
 * llegado. Al tocar un aviso se marca leído y se abre su pantalla.
 */

import {
  BellOff,
  BellRing,
  CalendarClock,
  ChartPie,
  ChevronLeft,
  Fuel,
  type LucideIcon,
  Smartphone,
  Target,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { haceCuanto } from '@/lib/dates';
import { type TipoNotificacion, useMarcarLeida, useMarcarTodasLeidas, useNotificaciones } from '../api';

/** Ícono y color por tipo de aviso. */
const ICONOS: Record<TipoNotificacion, { icono: LucideIcon; color: string }> = {
  debt_due: { icono: CalendarClock, color: 'text-gasto bg-gasto/15' },
  goal_reminder: { icono: Target, color: 'text-alerta bg-alerta/15' },
  goal_met: { icono: Trophy, color: 'text-acento bg-acento/15' },
  wallet_low: { icono: Smartphone, color: 'text-gasto bg-gasto/15' },
  fuel_low: { icono: Fuel, color: 'text-alerta bg-alerta/15' },
  weekly_summary: { icono: ChartPie, color: 'text-serie-neutra bg-serie-neutra/15' },
  monthly_summary: { icono: ChartPie, color: 'text-serie-neutra bg-serie-neutra/15' },
  test: { icono: BellRing, color: 'text-acento bg-acento/15' },
};

/**
 * Página del centro de notificaciones.
 */
export function NotificationsPage() {
  const navigate = useNavigate();
  const notificaciones = useNotificaciones();
  const marcarLeida = useMarcarLeida();
  const marcarTodas = useMarcarTodasLeidas();
  const datos = notificaciones.data;

  return (
    <>
      <Link to="/" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Inicio
      </Link>
      <PageHeader
        titulo="Notificaciones"
        subtitulo={datos?.unreadCount ? `${datos.unreadCount} sin leer` : undefined}
        acciones={
          datos?.unreadCount ? (
            <Button variante="fantasma" cargando={marcarTodas.isPending} onClick={() => marcarTodas.mutate()}>
              Marcar leídas
            </Button>
          ) : null
        }
      />

      {notificaciones.isPending ? (
        <ListSkeleton />
      ) : notificaciones.isError ? (
        <ErrorState mensaje={notificaciones.error.message} onReintentar={() => notificaciones.refetch()} />
      ) : datos?.items.length === 0 ? (
        <EmptyState
          icono={BellOff}
          titulo="Sin notificaciones"
          descripcion="Aquí verás recordatorios de cuotas, recurrentes, presupuestos y resúmenes."
        />
      ) : (
        <ul className="flex flex-col gap-2" data-tour="notificaciones-lista">
          <AnimatePresence initial={false}>
            {datos?.items.map((n) => {
              const { icono: Icono, color } = ICONOS[n.type] ?? ICONOS.test;
              const sinLeer = !n.readAt;
              return (
                <m.li key={n.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (sinLeer) marcarLeida.mutate(n.id);
                      if (n.url) navigate(n.url);
                    }}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-[18px] border p-3.5 text-left transition-colors',
                      sinLeer ? 'border-borde-fuerte bg-superficie' : 'border-transparent',
                    )}
                  >
                    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', color)}>
                      <Icono className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn('text-sm', sinLeer ? 'font-semibold' : 'font-medium text-texto-suave')}>
                          {n.title}
                        </span>
                        <span className="shrink-0 text-[11px] text-apagado">{haceCuanto(n.createdAt)}</span>
                      </span>
                      <span className="mt-0.5 block text-apagado text-sm">{n.body}</span>
                    </span>
                    {sinLeer && (
                      <>
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-acento" aria-hidden="true" />
                        <span className="sr-only">Sin leer</span>
                      </>
                    )}
                  </button>
                </m.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
}
