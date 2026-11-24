/**
 * Tipos y hooks de metas (`/goals`): resumen de metas diaria, semanal y mensual en ganancia
 * neta, y la meta mensual configurable.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';

/** Progreso de una meta, en centavos de ganancia neta. */
export interface ProgresoMeta {
  targetCents: number;
  achievedCents: number;
  remainingCents: number;
  met: boolean;
}

/** Totales de un día o periodo. Solo `netCents` cuenta para las metas. */
export interface Totales {
  workIncomeCents: number;
  workExpenseCents: number;
  netCents: number;
  personalExpenseCents: number;
  personalIncomeCents: number;
}

/** Resumen de metas que devuelve `GET /goals` (y el bloque `goals` del dashboard). */
export interface ResumenMetas {
  hasGoal: boolean;
  isWorkDay: boolean;
  day: ProgresoMeta & { baseCents: number };
  week: ProgresoMeta & { start: string; end: string };
  month: ProgresoMeta & { month: string; workDaysInMonth: number; remainingWorkDays: number };
  streak: number;
}

/** Meta mensual vigente (`inherited` = viene de un mes anterior). */
export interface MetaMensual {
  month: string;
  amountCents: number;
  inherited: boolean;
}

/** Resumen de metas de hoy. */
export function useMetas() {
  return useQuery({
    queryKey: claves.metas,
    queryFn: () => api.get<ResumenMetas & { totals: { today: Totales; month: Totales } }>('/goals'),
  });
}

/** Meta mensual de un mes `YYYY-MM`. */
export function useMetaMensual(mes: string) {
  return useQuery({
    queryKey: claves.metaMensual(mes),
    queryFn: () => api.get<MetaMensual>(`/goals/monthly?month=${mes}`),
  });
}

/** Guarda la meta mensual y refresca metas y dashboard. */
export function useGuardarMetaMensual() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: { month: string; amountCents: number }) => api.put<MetaMensual>('/goals/monthly', datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: claves.metas });
      queryClient.invalidateQueries({ queryKey: claves.dashboard });
    },
  });
}

/** Meta mensual sugerida: cuotas de deudas + promedio de gastos personales. */
export interface MetaSugerida {
  debtsCents: number;
  personalAverageCents: number;
  suggestedCents: number;
}

/** Meta sugerida para el mes. */
export function useMetaSugerida() {
  return useQuery({
    queryKey: [...claves.metas, 'sugerida'],
    queryFn: () => api.get<MetaSugerida>('/goals/suggestion'),
  });
}
