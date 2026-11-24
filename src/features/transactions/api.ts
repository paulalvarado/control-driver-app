/**
 * Tipos y hooks de datos de movimientos (`/transactions`), con lista infinita por cursor y
 * borrado con opción de deshacer.
 */
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';

export type TipoMovimiento = 'income' | 'expense' | 'transfer';
export type OrigenMovimiento = 'manual' | 'adjustment' | 'platform_commission' | 'trip' | 'refuel' | 'debt_payment';

/** Movimiento tal como lo devuelve la API (con nombres de cuenta y categoría). */
export interface Movimiento {
  id: number;
  type: TipoMovimiento;
  amountCents: number;
  date: string;
  description: string | null;
  notes: string | null;
  source: OrigenMovimiento;
  accountId: number;
  accountName: string;
  toAccountId: number | null;
  toAccountName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  /** work = cuenta para la ganancia neta; personal = no. */
  categoryScope: 'work' | 'personal' | null;
}

/** Datos para crear o editar un movimiento. */
export interface DatosMovimiento {
  type: TipoMovimiento;
  amountCents: number;
  accountId: number;
  toAccountId?: number | null;
  categoryId?: number | null;
  date: string;
  description?: string | null;
  notes?: string | null;
}

/** Filtros de la lista de movimientos. */
export interface FiltrosMovimientos {
  type?: TipoMovimiento;
  accountId?: number;
  categoryId?: number;
  q?: string;
  from?: string;
  to?: string;
}

/** Página de la lista paginada por cursor. */
interface PaginaMovimientos {
  items: Movimiento[];
  nextCursor: string | null;
}

/** Arma la query string omitiendo valores vacíos. */
function aQuery(parametros: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(parametros)) if (v !== undefined && v !== '') qs.set(k, String(v));
  return qs.toString();
}

/**
 * Lista infinita de movimientos: cada página trae 30 y el cursor de la siguiente.
 */
export function useMovimientos(filtros: FiltrosMovimientos = {}) {
  return useInfiniteQuery({
    queryKey: [...claves.movimientos, filtros],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.get<PaginaMovimientos>(`/transactions?${aQuery({ ...filtros, limit: 30, cursor: pageParam })}`),
    getNextPageParam: (ultima) => ultima.nextCursor ?? undefined,
  });
}

/** Crea (sin id) o edita (con id) un movimiento. */
export function useGuardarMovimiento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...datos }: DatosMovimiento & { id?: number }) =>
      id ? api.patch<Movimiento>(`/transactions/${id}`, datos) : api.post<Movimiento>('/transactions', datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Elimina (lógicamente) un movimiento. */
export function useEliminarMovimiento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/transactions/${id}`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Deshace la eliminación de un movimiento. */
export function useRestaurarMovimiento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<Movimiento>(`/transactions/${id}/restore`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Pide a la API la categoría más usada para una descripción parecida. */
export async function sugerirCategoria(texto: string, tipo: 'income' | 'expense') {
  const { categoryId } = await api.get<{ categoryId: number | null }>(
    `/transactions/suggest-category?${aQuery({ q: texto, type: tipo })}`,
  );
  return categoryId;
}
