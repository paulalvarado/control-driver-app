/**
 * Viajes (`/viajes`): lista del mes con tarifa, comisión y distancia; tocar un viaje permite
 * corregirlo o eliminarlo (sus movimientos se rehacen o se anulan).
 */
import { CarTaxiFront, ChevronLeft, Trash2 } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { avisar } from '@/components/ui/Toaster';
import { etiquetaDia, hoyIso } from '@/lib/dates';
import { formatearDistancia } from '@/lib/geo';
import { PLATAFORMAS, useEliminarViaje, useViajes, type Viaje } from '../api';
import { ManualTripSheet } from '../components/ManualTripSheet';

/**
 * Página de viajes del mes.
 */
export function TripsPage() {
  const hoy = hoyIso();
  const desde = `${hoy.slice(0, 7)}-01`;
  const viajes = useViajes(desde, hoy);
  const eliminar = useEliminarViaje();
  const [editando, setEditando] = useState<Viaje | null>(null);
  const [borrando, setBorrando] = useState<Viaje | null>(null);
  const lista = (viajes.data ?? []).filter((v) => v.status === 'completed');

  // Agrupar por fecha.
  const grupos = new Map<string, Viaje[]>();
  for (const v of lista) grupos.set(v.date, [...(grupos.get(v.date) ?? []), v]);

  return (
    <>
      <Link to="/jornada" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Jornada
      </Link>
      <PageHeader titulo="Viajes" subtitulo="Este mes" />
      {viajes.isError && <ErrorState mensaje={viajes.error.message} onReintentar={() => viajes.refetch()} />}
      {viajes.isPending ? (
        <ListSkeleton />
      ) : lista.length === 0 ? (
        <EmptyState icono={CarTaxiFront} titulo="Sin viajes este mes" descripcion="Inícialos desde el modo trabajo." />
      ) : (
        <div className="flex flex-col gap-5">
          {[...grupos].map(([fecha, items]) => (
            <section key={fecha} className="flex flex-col gap-1.5">
              <h2 className="flex justify-between font-semibold text-apagado text-sm">
                <span>{etiquetaDia(fecha)}</span>
                <Money centavos={items.reduce((s, v) => s + v.fareCents - v.commissionCents, 0)} />
              </h2>
              <AnimatePresence initial={false}>
                {items.map((v) => (
                  <m.div
                    key={v.id}
                    layout
                    exit={{ opacity: 0, x: -40 }}
                    className="flex items-center gap-3 rounded-2xl bg-superficie px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => setEditando(v)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex-1">
                        <span className="block font-medium text-sm">
                          {PLATAFORMAS[v.platform]} · {v.paymentMethod === 'cash' ? 'efectivo' : 'transferencia'}
                        </span>
                        <span className="block text-apagado text-xs">
                          {v.entryMode === 'manual' ? 'A mano' : formatearDistancia(v.distanceM)}
                          {v.commissionCents > 0 && (
                            <>
                              {' '}
                              · comisión <Money centavos={v.commissionCents} />
                            </>
                          )}
                        </span>
                      </span>
                      <Money centavos={v.fareCents} tono="ingreso" className="font-semibold" />
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar viaje"
                      onClick={() => setBorrando(v)}
                      className="text-apagado hover:text-peligro-suave"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </m.div>
                ))}
              </AnimatePresence>
            </section>
          ))}
        </div>
      )}

      <ManualTripSheet abierto={editando !== null} onCerrar={() => setEditando(null)} viaje={editando} />
      <ConfirmSheet
        abierto={borrando !== null}
        onCerrar={() => setBorrando(null)}
        titulo="¿Eliminar el viaje?"
        descripcion="Se anulan su ingreso y su comisión."
        etiquetaConfirmar="Eliminar"
        peligro
        cargando={eliminar.isPending}
        onConfirmar={() =>
          borrando &&
          eliminar.mutate(borrando.id, {
            onSuccess: () => {
              avisar({ mensaje: 'Viaje eliminado' });
              setBorrando(null);
            },
          })
        }
      />
    </>
  );
}
