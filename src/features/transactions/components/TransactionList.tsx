/**
 * Lista de movimientos agrupada por día ("Hoy", "Ayer", "Jue 18 de nov") con el neto de cada día
 * y carga incremental ("Cargar más").
 */

import { Receipt } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useMemo } from 'react';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { etiquetaDia } from '@/lib/dates';
import { useUiStore } from '@/stores/ui.store';
import { type FiltrosMovimientos, type Movimiento, useMovimientos } from '../api';
import { TransactionRow } from './TransactionRow';

/** Agrupa movimientos consecutivos por fecha (ya vienen ordenados de la API). */
function agruparPorDia(movimientos: Movimiento[]) {
  const grupos: { fecha: string; items: Movimiento[]; neto: number }[] = [];
  for (const mov of movimientos) {
    let grupo = grupos.at(-1);
    if (!grupo || grupo.fecha !== mov.date) {
      grupo = { fecha: mov.date, items: [], neto: 0 };
      grupos.push(grupo);
    }
    grupo.items.push(mov);
    if (mov.type === 'income') grupo.neto += mov.amountCents;
    if (mov.type === 'expense') grupo.neto -= mov.amountCents;
  }
  return grupos;
}

interface TransactionListProps {
  filtros?: FiltrosMovimientos;
  /** Mensaje del estado vacío (cambia si hay filtros activos). */
  textoVacio?: string;
}

/**
 * Lista completa con estados de carga, error, vacío y paginación. Al pulsar un movimiento se
 * abre la hoja de edición.
 */
export function TransactionList({ filtros = {}, textoVacio = 'Aún no hay movimientos' }: TransactionListProps) {
  const consulta = useMovimientos(filtros);
  const editarMovimiento = useUiStore((s) => s.editarMovimiento);
  const abrirAltaRapida = useUiStore((s) => s.abrirAltaRapida);

  const grupos = useMemo(() => agruparPorDia(consulta.data?.pages.flatMap((p) => p.items) ?? []), [consulta.data]);

  if (consulta.isPending) return <ListSkeleton filas={6} />;
  if (consulta.isError) return <ErrorState mensaje={consulta.error.message} onReintentar={() => consulta.refetch()} />;
  if (grupos.length === 0) {
    return (
      <EmptyState
        icono={Receipt}
        titulo={textoVacio}
        accion={
          <Button variante="secundario" onClick={() => abrirAltaRapida()}>
            Registrar movimiento
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <AnimatePresence initial={false}>
        {grupos.map((grupo) => (
          <m.section
            key={grupo.fecha}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            aria-label={etiquetaDia(grupo.fecha)}
          >
            <header className="mb-1 flex items-baseline justify-between">
              <h3 className="font-semibold text-sm text-texto-suave">{etiquetaDia(grupo.fecha)}</h3>
              {grupo.neto !== 0 && (
                <Money
                  centavos={grupo.neto}
                  tono={grupo.neto > 0 ? 'ingreso' : 'gasto'}
                  className="font-medium text-xs opacity-80"
                />
              )}
            </header>
            {grupo.items.map((mov) => (
              <TransactionRowAnimada key={mov.id} movimiento={mov} onPulsar={editarMovimiento} />
            ))}
          </m.section>
        ))}
      </AnimatePresence>

      {consulta.hasNextPage && (
        <Button
          variante="secundario"
          className="self-center"
          cargando={consulta.isFetchingNextPage}
          onClick={() => consulta.fetchNextPage()}
        >
          Cargar más
        </Button>
      )}
    </div>
  );
}

/** Fila con animación de layout para reacomodarse al agregar o quitar movimientos. */
function TransactionRowAnimada(props: Parameters<typeof TransactionRow>[0]) {
  return (
    <m.div layout="position" exit={{ opacity: 0, height: 0 }}>
      <TransactionRow {...props} />
    </m.div>
  );
}
