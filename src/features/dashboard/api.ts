/**
 * Tipos y hook del dashboard (`GET /dashboard`).
 */
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';
import type { ResumenMetas, Totales } from '../goals/api';
import type { Movimiento } from '../transactions/api';

export interface Dashboard {
  today: string;
  goals: ResumenMetas;
  /** Totales de hoy: solo `netCents` cuenta para las metas. */
  todayTotals: Totales;
  monthTotals: Totales;
  netWorthCents: number;
  /** Efectivo en la mano: suma de las cuentas de tipo efectivo. */
  cashCents: number;
  /** Saldo de la billetera de inDriver. */
  platformWalletCents: number;
  recentTransactions: Movimiento[];
}

/** Resumen de hoy para la pantalla de inicio. */
export function useDashboard() {
  return useQuery({ queryKey: claves.dashboard, queryFn: () => api.get<Dashboard>('/dashboard') });
}
