/**
 * Hooks de ajustes (`/settings`) y de respaldos de la base (`/backups`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';

/** Preferencias visibles de la app. */
export interface Ajustes extends AjustesAvisos {
  baseCurrency: string;
  /** Días de trabajo ISO: 1 = lunes … 7 = domingo. */
  workDays: number[];
  /** Comisión de inDriver sugerida por viaje, en puntos básicos. */
  defaultCommissionBp: number;
  /** Tutoriales guiados ya vistos (id@versión). */
  tutorialsSeen: string[];
}

/** Preferencias. */
export function useAjustes() {
  return useQuery({ queryKey: claves.ajustes, queryFn: () => api.get<Ajustes>('/settings') });
}

/** Guarda cambios parciales de preferencias y refresca lo que depende de ellas (metas). */
export function useGuardarAjustes() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cambios: Partial<Omit<Ajustes, 'baseCurrency'>>) => api.patch<Ajustes>('/settings', cambios),
    onSuccess: (ajustes) => {
      queryClient.setQueryData(claves.ajustes, ajustes);
      queryClient.invalidateQueries({ queryKey: claves.metas });
      queryClient.invalidateQueries({ queryKey: claves.dashboard });
    },
  });
}

/** Respaldo de la base de datos disponible en el servidor. */
export interface Respaldo {
  name: string;
  date: string;
  sizeBytes: number;
}

/** Respaldos disponibles. */
export function useRespaldos() {
  return useQuery({ queryKey: ['backups'], queryFn: () => api.get<Respaldo[]>('/backups') });
}

/** Crea el respaldo de hoy. */
export function useCrearRespaldo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ name: string; sizeBytes: number }>('/backups'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['backups'] }),
  });
}

/**
 * Descarga un archivo de la API (con la cookie de sesión) y lo guarda en el dispositivo.
 *
 * @param ruta Ruta relativa a /api/v1, p. ej. `/backups/control-driver-2026-11-23.db`.
 * @param nombre Nombre del archivo a guardar.
 */
export async function descargarArchivo(ruta: string, nombre: string) {
  const respuesta = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1${ruta}`, { credentials: 'include' });
  if (!respuesta.ok) throw new Error('No se pudo descargar el archivo');
  const url = URL.createObjectURL(await respuesta.blob());
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------------------------
// Avisos y notificaciones push
// ---------------------------------------------------------------------------------------------

/** Preferencias de avisos (parte de `GET /settings`). */
export interface AjustesAvisos {
  goalReminderTime: string;
  debtReminderDays: number[];
  walletLowCents: number;
  fuelLowPercent: number;
  quietHours: { enabled: boolean; start: string; end: string };
  notificationTypes: Record<string, boolean>;
}

/** Dispositivo registrado para push. */
export interface Dispositivo {
  id: number;
  label: string;
  platform: 'web' | 'android';
  active: boolean;
  lastSeenAt: string;
}

/** Si la API tiene configurada la cuenta de servicio de Firebase. */
export function useEstadoPush() {
  return useQuery({
    queryKey: [...claves.dispositivos, 'estado'],
    queryFn: () => api.get<{ configured: boolean }>('/push/status'),
  });
}

/** Dispositivos registrados para push. */
export function useDispositivos() {
  return useQuery({ queryKey: claves.dispositivos, queryFn: () => api.get<Dispositivo[]>('/push/devices') });
}

/** Pide permiso (tras un toque del usuario) y registra este dispositivo. */
export function useActivarPush() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await import('@/lib/push')).registrarDispositivo(true),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.dispositivos }),
  });
}

/** Revoca un dispositivo. */
export function useRevocarDispositivo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/push/devices/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.dispositivos }),
  });
}

/** Envía una notificación de prueba a todos los dispositivos. */
export function useProbarPush() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ ok: true; configured: boolean }>('/push/test'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: claves.notificaciones }),
  });
}
