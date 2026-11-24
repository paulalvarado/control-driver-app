/**
 * Hooks de ajustes (`/settings`) y de respaldos de la base (`/backups`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { claves } from '@/lib/query-keys';

/** Preferencias visibles de la app. */
export interface Ajustes {
  baseCurrency: string;
  /** Días de trabajo ISO: 1 = lunes … 7 = domingo. */
  workDays: number[];
  /** Comisión de inDriver sugerida por viaje, en puntos básicos. */
  defaultCommissionBp: number;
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
