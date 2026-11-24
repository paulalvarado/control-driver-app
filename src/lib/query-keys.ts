/**
 * Claves de TanStack Query centralizadas e invalidación conjunta de los datos financieros.
 * Un movimiento afecta saldos, dashboard, metas y listas: tras cualquier escritura se invalidan
 * todos juntos para que la interfaz quede coherente.
 */
import type { QueryClient } from '@tanstack/react-query';

export const claves = {
  dashboard: ['dashboard'] as const,
  metas: ['goals'] as const,
  metaMensual: (mes: string) => ['goals', 'monthly', mes] as const,
  cuentas: ['accounts'] as const,
  cuenta: (id: number) => ['accounts', id] as const,
  categorias: ['categories'] as const,
  movimientos: ['transactions'] as const,
  ajustes: ['settings'] as const,
};

/**
 * Invalida todo lo que depende de los movimientos y saldos.
 */
export function invalidarFinanzas(queryClient: QueryClient) {
  for (const clave of [claves.dashboard, claves.metas, claves.cuentas, claves.movimientos, claves.categorias]) {
    queryClient.invalidateQueries({ queryKey: clave });
  }
}
