/**
 * Hooks del centro de notificaciones (`/notifications`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';

export type TipoNotificacion =
  | 'debt_due'
  | 'goal_reminder'
  | 'goal_met'
  | 'wallet_low'
  | 'fuel_low'
  | 'weekly_summary'
  | 'monthly_summary'
  | 'test';

export interface Notificacion {
  id: number;
  type: TipoNotificacion;
  title: string;
  body: string;
  url: string | null;
  createdAt: string;
  readAt: string | null;
}

/** Historial de avisos y cantidad sin leer. */
export function useNotificaciones() {
  return useQuery({
    queryKey: claves.notificaciones,
    queryFn: () => api.get<{ items: Notificacion[]; unreadCount: number }>('/notifications'),
  });
}

/** Marca un aviso como leído. */
export function useMarcarLeida() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.post(`/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: claves.notificaciones });
      queryClient.invalidateQueries({ queryKey: claves.dashboard });
    },
  });
}

/** Marca todos los avisos como leídos. */
export function useMarcarTodasLeidas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: claves.notificaciones });
      queryClient.invalidateQueries({ queryKey: claves.dashboard });
    },
  });
}
