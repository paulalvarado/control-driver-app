/**
 * Tipos y hooks de datos de cuentas (`/accounts`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';

/** Tipos de cuenta que maneja la API. */
export type TipoCuenta = 'cash' | 'bank' | 'credit_card' | 'wallet' | 'platform_wallet' | 'savings';

/** Etiquetas e íconos por tipo de cuenta. */
export const TIPOS_CUENTA: Record<TipoCuenta, { etiqueta: string; icono: string }> = {
  cash: { etiqueta: 'Efectivo', icono: 'banknote' },
  bank: { etiqueta: 'Cuenta bancaria', icono: 'landmark' },
  credit_card: { etiqueta: 'Tarjeta de crédito', icono: 'credit-card' },
  wallet: { etiqueta: 'Billetera digital', icono: 'wallet' },
  platform_wallet: { etiqueta: 'Saldo de plataforma (inDriver)', icono: 'smartphone' },
  savings: { etiqueta: 'Ahorro', icono: 'piggy-bank' },
};

/** Cuenta con su saldo calculado por la API. */
export interface Cuenta {
  id: number;
  name: string;
  type: TipoCuenta;
  initialBalanceCents: number;
  creditLimitCents: number | null;
  color: string | null;
  icon: string | null;
  includeInTotal: boolean;
  archived: boolean;
  sortOrder: number;
  balanceCents: number;
}

/** Datos para crear o editar una cuenta. */
export interface DatosCuenta {
  name: string;
  type: TipoCuenta;
  initialBalanceCents: number;
  creditLimitCents?: number | null;
  color?: string | null;
  includeInTotal: boolean;
  archived?: boolean;
}

/** Cuentas activas (o todas con `archivadas`). */
export function useCuentas(archivadas = false) {
  return useQuery({
    queryKey: [...claves.cuentas, { archivadas }],
    queryFn: () => api.get<Cuenta[]>(`/accounts${archivadas ? '?archived=true' : ''}`),
  });
}

/** Una cuenta con su saldo. */
export function useCuenta(id: number) {
  return useQuery({ queryKey: claves.cuenta(id), queryFn: () => api.get<Cuenta>(`/accounts/${id}`) });
}

/** Crea o edita una cuenta (con `id` edita). */
export function useGuardarCuenta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...datos }: DatosCuenta & { id?: number }) =>
      id ? api.patch<Cuenta>(`/accounts/${id}`, datos) : api.post<Cuenta>('/accounts', datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Elimina una cuenta sin movimientos. */
export function useEliminarCuenta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/accounts/${id}`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Datos de un retiro (banco → efectivo) o depósito (efectivo → banco). */
export interface DatosMovimientoEfectivo {
  fromAccountId: number;
  toAccountId: number;
  amountCents: number;
  /** Comisión del banco o del cajero (0 si no hubo). */
  feeCents: number;
  date: string;
  notes?: string | null;
}

/**
 * Registra un retiro o depósito de efectivo: la API crea la transferencia y, si hubo comisión,
 * su gasto en "Comisiones bancarias".
 */
export function useMovimientoEfectivo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosMovimientoEfectivo) => api.post('/transactions/cash', datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Ajusta la cuenta a su saldo real. */
export function useAjustarSaldo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, realBalanceCents }: { id: number; realBalanceCents: number }) =>
      api.post<Cuenta>(`/accounts/${id}/adjust`, { realBalanceCents }),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}
