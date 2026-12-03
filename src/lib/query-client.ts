/**
 * Configuración de TanStack Query: caché de datos del servidor, reintentos y manejo global
 * de la sesión expirada.
 */
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api-client';

/** Clave de la consulta de sesión (`GET /auth/me`). La usa RequireAuth para redirigir. */
export const CLAVE_SESION = ['auth', 'sesion'] as const;

/**
 * No se reintentan errores 4xx (no cambiarán al reintentar); sí los de red y 5xx, hasta 2 veces.
 */
function debeReintentar(intentos: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return intentos < 2;
}

/**
 * Crea el QueryClient de la app. Si cualquier consulta o mutación recibe 401, se marca la
 * sesión como cerrada y RequireAuth envía al usuario al login. Si recibe 403 por contraseña
 * temporal, se vuelve a pedir la sesión y RequireAuth muestra el cambio de contraseña.
 */
export function crearQueryClient(): QueryClient {
  const alFallar = (error: unknown) => {
    if (error instanceof ApiError && error.esNoAutorizado) {
      cliente.setQueryData(CLAVE_SESION, null);
    } else if (error instanceof ApiError && error.requiereCambioDeContrasena) {
      cliente.invalidateQueries({ queryKey: CLAVE_SESION });
    }
  };

  const cliente: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: alFallar }),
    mutationCache: new MutationCache({ onError: alFallar }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: debeReintentar,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });

  return cliente;
}
