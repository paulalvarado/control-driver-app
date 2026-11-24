/**
 * Hooks de datos de autenticación (TanStack Query) sobre los endpoints `/auth/*`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '@/lib/api-client';
import { CLAVE_SESION } from '@/lib/query-client';
import type { DatosLogin, Sesion } from './schemas';

/**
 * Sesión actual. Devuelve `null` si no hay sesión (401) en lugar de lanzar error, para que
 * RequireAuth pueda redirigir al login sin mostrar una pantalla de error.
 */
export function useSesion() {
  return useQuery({
    queryKey: CLAVE_SESION,
    queryFn: async (): Promise<Sesion | null> => {
      try {
        return await api.get<Sesion>('/auth/me');
      } catch (error) {
        if (error instanceof ApiError && error.esNoAutorizado) return null;
        throw error;
      }
    },
    staleTime: 5 * 60_000,
  });
}

/**
 * Inicia sesión. La API responde con la cookie httpOnly; aquí solo se guarda el usuario.
 */
export function useIniciarSesion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosLogin) => api.post<Sesion>('/auth/login', datos),
    onSuccess: (sesion) => queryClient.setQueryData(CLAVE_SESION, sesion),
  });
}

/**
 * Cierra la sesión. Con `todas: true` invalida la sesión en todos los dispositivos.
 * Al terminar limpia toda la caché para no dejar datos financieros en memoria.
 */
export function useCerrarSesion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ todas = false }: { todas?: boolean } = {}) =>
      api.post<{ ok: true }>(todas ? '/auth/logout-all' : '/auth/logout'),
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(CLAVE_SESION, null);
    },
  });
}
