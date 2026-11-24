/**
 * Tipos y hook de reportes (`/reports`) y exportación CSV.
 */
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';
import type { Totales } from '../goals/api';
import { descargarArchivo } from '../settings/api';

/** Gasto de una categoría en el periodo. */
export interface CategoriaReporte {
  categoryId: number;
  name: string;
  icon: string | null;
  color: string | null;
  scope?: 'work' | 'personal';
  totalCents: number;
  /** Porcentaje del total del grupo (lo calcula la página). */
  percent: number;
}

/** Día de la serie diaria. */
export interface DiaReporte {
  date: string;
  netCents: number;
  targetCents: number;
  workIncomeCents: number;
  workExpenseCents: number;
  personalExpenseCents: number;
  isWorkDay: boolean;
  met: boolean;
}

export interface Reporte {
  from: string;
  to: string;
  totals: Totales;
  daily: DiaReporte[];
  daysMet: number;
  workDays: number;
  byWeekday: { weekday: number; averageNetCents: number; days: number }[];
  byCategory: CategoriaReporte[];
  wallet: { rechargesCents: number; commissionsCents: number };
  performance: {
    shiftsCount: number;
    hours: number;
    distanceKm: number;
    tripsCount: number;
    tripsDistanceKm: number;
    emptyPercent: number | null;
    averageFareCents: number;
    profitPerHourCents: number | null;
    profitPerKmCents: number | null;
  };
  fuel: {
    refuels: {
      filledAt: string;
      amountCents: number;
      pricePerGallonCents: number;
      gallons: number;
      fullTank: boolean;
    }[];
    spentCents: number;
    gallons: number;
  };
  tripOrigins: { latE7: number | null; lngE7: number | null; fareCents: number }[];
}

/** Reporte del rango. */
export function useReporte(desde: string, hasta: string) {
  return useQuery({
    queryKey: [...claves.reportes, desde, hasta],
    queryFn: () => api.get<Reporte>(`/reports?from=${desde}&to=${hasta}`),
  });
}

/** Descarga los movimientos del rango en CSV. */
export function exportarCsv(desde: string, hasta: string) {
  return descargarArchivo(`/reports/export.csv?from=${desde}&to=${hasta}`, `control-driver-${desde}-a-${hasta}.csv`);
}
