/**
 * Hooks del administrador (`/admin/*`): conductores e invitaciones. El administrador gestiona
 * las cuentas, pero no ve los datos de los conductores.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RolUsuario } from '@/features/auth/schemas';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';

/** Usuario según `GET /admin/users` (solo datos de la cuenta). */
export interface UsuarioAdmin {
  id: number;
  username: string;
  displayName: string | null;
  role: RolUsuario;
  active: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/** Estado de una invitación. */
export type EstadoInvitacion = 'pending' | 'used' | 'revoked' | 'expired';

/** Invitación según `GET /admin/invitations` (el código solo viene al crearla). */
export interface Invitacion {
  id: number;
  note: string | null;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  usedByUsername: string | null;
  status: EstadoInvitacion;
}

/** Invitación recién creada, con su código en claro. */
export interface InvitacionCreada extends Omit<Invitacion, 'usedAt' | 'revokedAt' | 'usedByUsername'> {
  code: string;
}

/** Conductores y administrador. */
export function useUsuarios() {
  return useQuery({ queryKey: claves.usuarios, queryFn: () => api.get<UsuarioAdmin[]>('/admin/users') });
}

/** Activa o desactiva un conductor (desactivarlo cierra sus sesiones). */
export function useCambiarEstadoUsuario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      api.patch<UsuarioAdmin>(`/admin/users/${id}`, { active }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.usuarios }),
  });
}

/** Restablece la contraseña: devuelve una temporal que se muestra una sola vez. */
export function useRestablecerContrasena() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post<{ temporaryPassword: string }>(`/admin/users/${id}/reset-password`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.usuarios }),
  });
}

/** Invitaciones (las 100 más recientes). */
export function useInvitaciones() {
  return useQuery({ queryKey: claves.invitaciones, queryFn: () => api.get<Invitacion[]>('/admin/invitations') });
}

/** Crea una invitación de un solo uso. */
export function useCrearInvitacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: { note: string | null; expiresInDays: number }) =>
      api.post<InvitacionCreada>('/admin/invitations', datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.invitaciones }),
  });
}

/** Revoca una invitación pendiente. */
export function useRevocarInvitacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/admin/invitations/${id}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: claves.invitaciones }),
  });
}
