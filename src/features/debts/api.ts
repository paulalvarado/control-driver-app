/**
 * Tipos y hooks de datos de deudas (`/debts`), pagos y simulación.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';

export type DireccionDeuda = 'i_owe' | 'owed_to_me';
export type TipoDeuda = 'loan' | 'credit_card' | 'personal' | 'mortgage' | 'other';
/** `biweekly` = cada 14 días; `semimonthly` = quincenal (días 15 y fin de mes). */
export type FrecuenciaDeuda = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'single';
export type EstadoDeuda = 'active' | 'paid' | 'cancelled';

export const TIPOS_DEUDA: Record<TipoDeuda, string> = {
  loan: 'Préstamo',
  credit_card: 'Tarjeta de crédito',
  personal: 'Personal',
  mortgage: 'Hipoteca',
  other: 'Otra',
};

export const FRECUENCIAS: Record<FrecuenciaDeuda, string> = {
  monthly: 'Mensual',
  semimonthly: 'Quincenal',
  biweekly: 'Cada 2 semanas',
  weekly: 'Semanal',
  single: 'Pago único',
};

/** Proyección de término calculada por la API. */
export interface Proyeccion {
  remainingInstallments: number | null;
  totalInterestCents: number;
  payable: boolean;
  estimatedEndDate: string | null;
}

export interface PagoDeuda {
  id: number;
  debtId: number;
  transactionId: number | null;
  date: string;
  amountCents: number;
  principalCents: number;
  interestCents: number;
  feesCents: number;
}

/** Deuda con sus datos calculados. */
export interface Deuda {
  id: number;
  name: string;
  counterparty: string | null;
  direction: DireccionDeuda;
  type: TipoDeuda;
  originalAmountCents: number;
  originalStartDate: string;
  trackingStartDate: string;
  balanceAtTrackingStartCents: number;
  annualInterestRateBp: number | null;
  installmentCents: number | null;
  frequency: FrecuenciaDeuda;
  dueDay: number | null;
  totalInstallments: number | null;
  installmentsPaidBefore: number;
  defaultAccountId: number | null;
  status: EstadoDeuda;
  notes: string | null;
  balanceCents: number;
  paidCents: number;
  percentPaid: number;
  installmentsPaid: number;
  lastPaymentDate: string | null;
  nextDueDate: string | null;
  projection: Proyeccion;
  payments?: PagoDeuda[];
}

/** Campos editables de una deuda. */
export type DatosDeuda = Partial<
  Pick<
    Deuda,
    | 'name'
    | 'counterparty'
    | 'direction'
    | 'type'
    | 'originalAmountCents'
    | 'originalStartDate'
    | 'trackingStartDate'
    | 'balanceAtTrackingStartCents'
    | 'annualInterestRateBp'
    | 'installmentCents'
    | 'frequency'
    | 'dueDay'
    | 'totalInstallments'
    | 'installmentsPaidBefore'
    | 'defaultAccountId'
    | 'status'
    | 'notes'
  >
>;

export interface DatosPago {
  date: string;
  amountCents: number;
  interestCents?: number;
  feesCents?: number;
  accountId: number;
}

export interface Simulacion {
  current: Proyeccion;
  withExtra: Proyeccion;
  interestSavedCents: number;
  installmentsSaved: number | null;
}

/** Deudas (todas; se filtran por dirección y estado en el cliente). */
export function useDeudas() {
  return useQuery({ queryKey: claves.deudas, queryFn: () => api.get<Deuda[]>('/debts') });
}

/** Detalle de una deuda con sus pagos. */
export function useDeuda(id: number) {
  return useQuery({ queryKey: claves.deuda(id), queryFn: () => api.get<Deuda>(`/debts/${id}`) });
}

/** Crea (sin id) o edita (con id) una deuda. */
export function useGuardarDeuda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...datos }: DatosDeuda & { id?: number }) =>
      id ? api.patch<Deuda>(`/debts/${id}`, datos) : api.post<Deuda>('/debts', datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Elimina (lógicamente) una deuda. */
export function useEliminarDeuda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/debts/${id}`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Registra un pago (crea también el movimiento en la cuenta). */
export function useRegistrarPago(idDeuda: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosPago) => api.post<Deuda>(`/debts/${idDeuda}/payments`, datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Anula un pago y su movimiento. */
export function useAnularPago(idDeuda: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idPago: number) => api.delete<Deuda>(`/debts/${idDeuda}/payments/${idPago}`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Simula un abono extra por periodo (solo cuando hay un monto > 0). */
export function useSimulacion(idDeuda: number, extraCentavos: number) {
  return useQuery({
    queryKey: [...claves.deuda(idDeuda), 'simulacion', extraCentavos],
    queryFn: () => api.get<Simulacion>(`/debts/${idDeuda}/simulate?extraCents=${extraCentavos}`),
    enabled: extraCentavos > 0,
  });
}
