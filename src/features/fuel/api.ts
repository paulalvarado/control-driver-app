/**
 * Tipos y hooks de vehículo y combustible (`/vehicle`, `/refuels`), con conversiones entre las
 * unidades de la API (ml, m/L) y las que usa el conductor (galones, km/galón).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';

/** Mililitros en un galón estadounidense. */
export const ML_POR_GALON = 3785.411784;
export const galonesAMl = (g: number) => Math.round(g * ML_POR_GALON);
export const mlAGalones = (ml: number) => ml / ML_POR_GALON;
export const kmGalonAMPorL = (k: number) => Math.round((k * 1_000_000) / ML_POR_GALON);
export const mPorLAKmGalon = (m: number) => (m * ML_POR_GALON) / 1_000_000;

export interface Vehiculo {
  id: number;
  name: string;
  fuelType: 'regular' | 'special' | 'diesel';
  tankCapacityMl: number;
  estimatedMPerL: number;
  initialOdometerM: number | null;
}

export interface Repostaje {
  id: number;
  filledAt: string;
  amountCents: number;
  pricePerGallonCents: number;
  volumeMl: number;
  fullTank: boolean;
  station: string | null;
}

/** Estado de combustible que devuelve `GET /vehicle`. */
export interface EstadoCombustible {
  vehicle: Vehiculo | null;
  efficiency: {
    mPerL: number;
    kmPerGallon: number;
    measured: boolean;
    cycles: { desde: string; hasta: string; distanciaM: number; volumenMl: number; kmPerGallon: number }[];
  };
  pricePerGallonCents: number;
  costPerKmCents: number;
  tank: { capacityMl: number; levelMl: number | null; percent: number | null; rangeKm: number | null } | null;
  refuels: Repostaje[];
}

/** Estado de combustible. */
export function useCombustible() {
  return useQuery({ queryKey: claves.combustible, queryFn: () => api.get<EstadoCombustible>('/vehicle') });
}

/** Refresca combustible y finanzas tras un cambio. */
function useAlGuardar() {
  const queryClient = useQueryClient();
  return (estado?: EstadoCombustible) => {
    if (estado) queryClient.setQueryData(claves.combustible, estado);
    else queryClient.invalidateQueries({ queryKey: claves.combustible });
    invalidarFinanzas(queryClient);
  };
}

/** Crea o actualiza el vehículo. */
export function useGuardarVehiculo() {
  const alGuardar = useAlGuardar();
  return useMutation({
    mutationFn: (datos: Omit<Vehiculo, 'id' | 'initialOdometerM'> & { initialOdometerM?: number | null }) =>
      api.put<EstadoCombustible>('/vehicle', datos),
    onSuccess: alGuardar,
  });
}

/** Ajusta a mano el nivel del tanque. */
export function useAjustarNivel() {
  const alGuardar = useAlGuardar();
  return useMutation({
    mutationFn: (levelMl: number) => api.post<EstadoCombustible>('/vehicle/level', { levelMl }),
    onSuccess: alGuardar,
  });
}

/** Datos de un repostaje nuevo. */
export interface DatosRepostaje {
  amountCents: number;
  pricePerGallonCents: number;
  fullTank: boolean;
  accountId: number;
  odometerM?: number | null;
  station?: string | null;
}

/** Registra un repostaje (y su gasto en "Gasolina"). */
export function useRegistrarRepostaje() {
  const alGuardar = useAlGuardar();
  return useMutation({
    mutationFn: (datos: DatosRepostaje) => api.post('/refuels', { ...datos, clientId: crypto.randomUUID() }),
    onSuccess: () => alGuardar(),
  });
}

/** Elimina un repostaje y su gasto. */
export function useEliminarRepostaje() {
  const alGuardar = useAlGuardar();
  return useMutation({ mutationFn: (id: number) => api.delete(`/refuels/${id}`), onSuccess: () => alGuardar() });
}
