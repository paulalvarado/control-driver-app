/**
 * Tipos y consultas del modo trabajo (`/work`): estado actual, jornadas, viajes y correcciones.
 * Las acciones del modo trabajo (encender, viajes) van por la cola de salida (`controller.ts`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';
import type { Plataforma } from './store';

/** Viaje tal como lo devuelve la API. */
export interface Viaje {
  id: number;
  clientId: string;
  shiftClientId: string | null;
  platform: Plataforma;
  status: 'active' | 'completed' | 'cancelled';
  entryMode: 'tracked' | 'manual';
  startedAt: string;
  endedAt: string | null;
  date: string;
  distanceM: number;
  fareCents: number;
  paymentMethod: 'cash' | 'transfer';
  commissionCents: number;
  fuelCostCents: number;
  routePolyline: string | null;
  originLatE7: number | null;
  originLngE7: number | null;
  destinationLatE7: number | null;
  destinationLngE7: number | null;
  notes: string | null;
}

/** Resumen de una jornada. */
export interface ResumenJornada {
  id: number;
  clientId: string;
  startedAt: string;
  endedAt: string | null;
  active: boolean;
  distanceM: number;
  routePolyline: string | null;
  durationMin: number;
  tripsCount: number;
  tripsDistanceM: number;
  emptyDistanceM: number;
  faresCents: number;
  commissionsCents: number;
  fuelCostCents: number;
  estimatedProfitCents: number;
  profitPerHourCents: number;
  trips?: Viaje[];
}

/** Estado actual del modo trabajo en el servidor. */
export interface EstadoServidor {
  shift: ResumenJornada | null;
  activeTrip: Viaje | null;
  lastPoint: { latE7: number; lngE7: number; recordedAt: string } | null;
  suggestedCommissionBp: number;
}

/** Estado actual (se refresca cada 20 s mientras se usa). */
export function useEstadoTrabajo(activo = true) {
  return useQuery({
    queryKey: [...claves.trabajo, 'actual'],
    queryFn: () => api.get<EstadoServidor>('/work/current'),
    refetchInterval: activo ? 20_000 : false,
  });
}

/** Jornadas recientes. */
export function useJornadas() {
  return useQuery({
    queryKey: [...claves.trabajo, 'jornadas'],
    queryFn: () => api.get<ResumenJornada[]>('/work/shifts?limit=20'),
  });
}

/** Detalle de una jornada con viajes y recorrido. */
export function useJornada(clientId: string | undefined) {
  return useQuery({
    queryKey: [...claves.trabajo, 'jornada', clientId],
    queryFn: () => api.get<ResumenJornada>(`/work/shifts/${clientId}`),
    enabled: Boolean(clientId),
  });
}

/** Viajes en un rango de fechas. */
export function useViajes(desde: string, hasta: string) {
  return useQuery({
    queryKey: [...claves.trabajo, 'viajes', desde, hasta],
    queryFn: () => api.get<Viaje[]>(`/work/trips?from=${desde}&to=${hasta}&limit=200`),
  });
}

/** Invalida trabajo y finanzas tras un cambio. */
function useInvalidar() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: claves.trabajo });
    invalidarFinanzas(queryClient);
  };
}

/** Datos de un viaje manual o de una corrección. */
export interface DatosViaje {
  fareCents: number;
  paymentMethod: 'cash' | 'transfer';
  platform: Plataforma;
  commissionCents?: number;
  distanceM?: number;
  notes?: string | null;
}

/** Registra un viaje a mano (sin GPS). */
export function useViajeManual() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (datos: DatosViaje & { date: string }) =>
      api.post<Viaje>('/work/trips/manual', { ...datos, clientId: crypto.randomUUID() }),
    onSuccess: invalidar,
  });
}

/** Corrige un viaje completado. */
export function useCorregirViaje() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, ...datos }: Partial<DatosViaje> & { id: number }) =>
      api.patch<Viaje>(`/work/trips/${id}`, datos),
    onSuccess: invalidar,
  });
}

/** Elimina un viaje y sus movimientos. */
export function useEliminarViaje() {
  const invalidar = useInvalidar();
  return useMutation({ mutationFn: (id: number) => api.delete(`/work/trips/${id}`), onSuccess: invalidar });
}

/** Etiquetas de plataforma. */
export const PLATAFORMAS: Record<Plataforma, string> = {
  indriver: 'inDriver',
  private: 'Particular',
  other: 'Otra',
};
