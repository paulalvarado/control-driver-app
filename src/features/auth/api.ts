/**
 * Hooks de datos de autenticación (TanStack Query) sobre los endpoints `/auth/*`.
 */
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, api } from '@/lib/api-client';
import { borrarTokenDispositivo, esNativo, guardarTokenDispositivo } from '@/lib/plataforma';
import { CLAVE_SESION } from '@/lib/query-client';
import { fijarUsuarioDelDispositivo, usuarioDelDispositivo } from '@/lib/usuario-dispositivo';
import type { DatosCambioContrasena, DatosLogin, DatosRegistro, Sesion } from './schemas';

/**
 * Deja el teléfono listo para el usuario que acaba de entrar. Si es otra cuenta distinta de la
 * última que usó este teléfono: detiene el GPS y olvida la jornada local, borra el token del
 * envío nativo y vacía la caché de datos (para no mostrarle nada del anterior). Lo pendiente de
 * enviar del anterior se queda en la cola hasta que vuelva a entrar.
 */
export async function prepararDispositivo(queryClient: QueryClient, sesion: Sesion) {
  if (usuarioDelDispositivo() !== sesion.id) {
    const { soltarModoTrabajoLocal } = await import('@/features/work/controller');
    await soltarModoTrabajoLocal();
    borrarTokenDispositivo();
    queryClient.clear();
  }
  fijarUsuarioDelDispositivo(sesion.id);
  queryClient.setQueryData(CLAVE_SESION, sesion);
}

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
 * Inicia sesión. La API responde con la cookie httpOnly; aquí se prepara el teléfono para ese
 * usuario y se guarda la sesión.
 */
export function useIniciarSesion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosLogin) => api.post<Sesion>('/auth/login', datos),
    onSuccess: (sesion) => prepararDispositivo(queryClient, sesion),
  });
}

/**
 * Crea una cuenta de conductor con un código de invitación (la API deja la sesión iniciada).
 */
export function useRegistrarse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ confirmacion: _c, displayName, ...datos }: DatosRegistro) =>
      api.post<Sesion>('/auth/register', { ...datos, displayName: displayName || null }),
    onSuccess: (sesion) => prepararDispositivo(queryClient, sesion),
  });
}

/**
 * Cambia la contraseña. La API cierra las demás sesiones y renueva la cookie de este
 * dispositivo; el token del envío nativo también se renueva (el viejo deja de valer).
 */
export function useCambiarContrasena() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: DatosCambioContrasena) =>
      api.post<Sesion>('/auth/change-password', { currentPassword, newPassword }),
    onSuccess: async (sesion) => {
      borrarTokenDispositivo();
      queryClient.setQueryData(CLAVE_SESION, sesion);
      if (esNativo()) {
        const { token } = await api.post<{ token: string }>('/auth/device-token').catch(() => ({ token: '' }));
        if (token) guardarTokenDispositivo(token);
      }
      // Lo que falló con 403 mientras la contraseña era temporal se vuelve a pedir.
      queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== CLAVE_SESION[0] });
    },
  });
}

/** Cambia el nombre visible. */
export function useActualizarPerfil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (displayName: string | null) => api.patch<Sesion>('/auth/me', { displayName }),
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
      borrarTokenDispositivo();
      queryClient.clear();
      queryClient.setQueryData(CLAVE_SESION, null);
    },
  });
}
