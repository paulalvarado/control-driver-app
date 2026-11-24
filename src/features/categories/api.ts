/**
 * Tipos y hooks de datos de categorías (`/categories`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves, invalidarFinanzas } from '@/lib/query-keys';

export type TipoCategoria = 'income' | 'expense';
/** work = del trabajo (cuenta para la ganancia neta y las metas); personal = no. */
export type AmbitoCategoria = 'work' | 'personal';

export interface Categoria {
  id: number;
  name: string;
  kind: TipoCategoria;
  scope: AmbitoCategoria;
  parentId: number | null;
  color: string | null;
  icon: string | null;
  isSystem: boolean;
  archived: boolean;
  transactionCount: number;
}

export interface DatosCategoria {
  name: string;
  kind?: TipoCategoria;
  scope?: AmbitoCategoria;
  color?: string | null;
  icon?: string | null;
  parentId?: number | null;
  archived?: boolean;
}

/** Todas las categorías activas (se filtran por tipo en el cliente: son pocas). */
export function useCategorias() {
  return useQuery({
    queryKey: claves.categorias,
    queryFn: () => api.get<Categoria[]>('/categories'),
    staleTime: 5 * 60_000,
  });
}

/** Crea (sin id) o edita (con id) una categoría. */
export function useGuardarCategoria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...datos }: DatosCategoria & { id?: number }) =>
      id ? api.patch<Categoria>(`/categories/${id}`, datos) : api.post<Categoria>('/categories', datos),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}

/** Elimina una categoría, moviendo sus movimientos a `reasignarA` si los tiene. */
export function useEliminarCategoria() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reasignarA }: { id: number; reasignarA?: number }) =>
      api.delete(`/categories/${id}${reasignarA ? `?reassignTo=${reasignarA}` : ''}`),
    onSuccess: () => invalidarFinanzas(queryClient),
  });
}
