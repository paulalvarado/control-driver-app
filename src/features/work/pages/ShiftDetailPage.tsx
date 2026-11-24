/**
 * Resumen de una jornada (`/jornada/:clientId`): recorrido dibujado en el mapa, cifras que
 * aparecen escalonadas (tiempo, km, km en vacío, tarifas, comisiones, gasolina estimada,
 * ganancia estimada y por hora) y los viajes.
 */
import { ChevronLeft } from 'lucide-react';
import { m } from 'motion/react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { Mapa } from '@/components/map/Mapa';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { SectionTitle } from '@/components/ui/Card';
import { fechaLarga, hoyIso } from '@/lib/dates';
import { decodificarPolyline, formatearDistancia, formatearDuracion } from '@/lib/geo';
import { PLATAFORMAS, useJornada } from '../api';

/**
 * Página de resumen de jornada.
 */
export function ShiftDetailPage() {
  const { clientId } = useParams();
  const jornada = useJornada(clientId);
  const j = jornada.data;
  const ruta = useMemo(() => decodificarPolyline(j?.routePolyline), [j?.routePolyline]);

  return (
    <>
      <Link to="/jornada" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Jornada
      </Link>
      {jornada.isError && <ErrorState mensaje={jornada.error.message} onReintentar={() => jornada.refetch()} />}
      {!j ? (
        <ListSkeleton />
      ) : (
        <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-5">
          <m.header variants={variantesElemento}>
            <p className="text-apagado text-sm">{fechaLarga(hoyIso(new Date(j.startedAt)))}</p>
            <h1 className="font-bold font-display text-[28px] leading-tight">Resumen de la jornada</h1>
          </m.header>

          <m.div variants={variantesElemento}>
            {ruta.length > 1 ? (
              <Mapa ruta={ruta} className="h-64" etiqueta="Recorrido de la jornada" />
            ) : (
              <p className="rounded-[20px] bg-superficie p-4 text-apagado text-sm">
                {j.active ? 'El recorrido se dibuja al apagar el modo trabajo.' : 'Sin recorrido GPS en esta jornada.'}
              </p>
            )}
          </m.div>

          <m.section variants={variantesElemento} className="rounded-3xl bg-acento p-5 text-acento-tinta">
            <p className="font-semibold text-xs">Ganancia estimada de la jornada</p>
            <AnimatedMoney
              centavos={j.estimatedProfitCents}
              className="cifras block font-bold text-[40px] leading-tight"
            />
            <p className="font-medium text-xs">
              Tarifas − comisiones − gasolina estimada · <Money centavos={j.profitPerHourCents} className="font-bold" />{' '}
              por hora
            </p>
          </m.section>

          <m.div variants={variantesEscalonadas} className="grid grid-cols-2 gap-3">
            {[
              ['Tiempo', formatearDuracion(j.durationMin)],
              ['Recorrido', formatearDistancia(j.distanceM)],
              ['Con pasajero', formatearDistancia(j.tripsDistanceM)],
              ['En vacío', formatearDistancia(j.emptyDistanceM)],
            ].map(([titulo, valor]) => (
              <m.div key={titulo} variants={variantesElemento} className="rounded-2xl bg-superficie p-3.5">
                <p className="text-apagado text-xs">{titulo}</p>
                <p className="cifras font-bold text-lg">{valor}</p>
              </m.div>
            ))}
            {(
              [
                ['Tarifas', j.faresCents],
                ['Comisiones', j.commissionsCents],
                ['Gasolina estimada', j.fuelCostCents],
                ['Viajes', null],
              ] as const
            ).map(([titulo, valor]) => (
              <m.div key={titulo} variants={variantesElemento} className="rounded-2xl bg-superficie p-3.5">
                <p className="text-apagado text-xs">{titulo}</p>
                {valor === null ? (
                  <p className="cifras font-bold text-lg">{j.tripsCount}</p>
                ) : (
                  <Money centavos={valor} className="cifras block font-bold text-lg" />
                )}
              </m.div>
            ))}
          </m.div>

          <m.section variants={variantesElemento} className="flex flex-col gap-2">
            <SectionTitle>Viajes</SectionTitle>
            {(j.trips ?? [])
              .filter((t) => t.status !== 'active')
              .map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-2xl bg-superficie px-4 py-3 text-sm"
                >
                  <span>
                    <span className="font-medium">{PLATAFORMAS[t.platform]}</span>
                    <span className="text-apagado">
                      {' '}
                      · {t.status === 'cancelled' ? 'cancelado' : formatearDistancia(t.distanceM)}
                    </span>
                  </span>
                  {t.status === 'completed' && (
                    <Money centavos={t.fareCents} tono="ingreso" className="font-semibold" />
                  )}
                </div>
              ))}
          </m.section>
          <p className="text-apagado text-xs">
            La gasolina de la jornada es una estimación (km × costo por km). Lo que cuenta para tu ganancia neta es lo
            que pagas al repostar.
          </p>
        </m.div>
      )}
    </>
  );
}
