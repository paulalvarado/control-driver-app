/**
 * Componente sin interfaz que mantiene vivo el modo trabajo mientras hay sesión:
 * - Reanuda el GPS si la jornada quedó encendida (p. ej. al reabrir la app).
 * - Envía la cola de salida cada 15 s, al volver la conexión y al volver a primer plano.
 * - En Android renueva el token de dispositivo para el envío nativo en segundo plano.
 * Se monta una vez dentro del AppShell.
 */
import { App } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/lib/api-client';
import { esNativo, guardarTokenDispositivo } from '@/lib/plataforma';
import { claves, invalidarFinanzas } from '@/lib/query-keys';
import { asegurarRastreo, definirAlSincronizar, sincronizar } from '../controller';
import { pendientes } from '../lib/outbox';
import { useTrabajoStore } from '../store';

/** Intervalo de envío de la cola. */
const INTERVALO_MS = 15_000;

/** Pide un token de dispositivo nuevo (solo en Android). */
async function renovarToken() {
  if (!esNativo()) return;
  try {
    const { token } = await api.post<{ token: string }>('/auth/device-token');
    guardarTokenDispositivo(token);
  } catch {
    // Sin conexión: se reintenta al volver a primer plano.
  }
}

/**
 * Monta los efectos del modo trabajo.
 */
export function WorkRuntime() {
  const queryClient = useQueryClient();
  const hayJornada = useTrabajoStore((s) => Boolean(s.jornada));

  // Qué refrescar cuando la cola se vacía.
  useEffect(() => {
    definirAlSincronizar(() => {
      queryClient.invalidateQueries({ queryKey: claves.trabajo });
      invalidarFinanzas(queryClient);
    });
    return () => definirAlSincronizar(null);
  }, [queryClient]);

  // Token de dispositivo y contador de pendientes al abrir.
  useEffect(() => {
    void renovarToken().then(() => sincronizar());
    void pendientes().then((n) => useTrabajoStore.getState().setPendientes(n));
  }, []);

  // GPS: se reanuda si la jornada sigue encendida.
  useEffect(() => {
    if (hayJornada) void asegurarRastreo();
  }, [hayJornada]);

  // Envío periódico (solo si hay algo que enviar o una jornada activa).
  useEffect(() => {
    const id = window.setInterval(() => {
      const { jornada, pendientes: n } = useTrabajoStore.getState();
      if (jornada || n > 0) void sincronizar();
    }, INTERVALO_MS);
    return () => window.clearInterval(id);
  }, []);

  // Conexión recuperada y vuelta a primer plano.
  useEffect(() => {
    const quitar: (() => void)[] = [];
    if (esNativo()) {
      Network.addListener('networkStatusChange', (estado) => {
        if (estado.connected) void sincronizar();
      }).then((h) => quitar.push(() => void h.remove()));
      App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) void renovarToken().then(() => sincronizar());
      }).then((h) => quitar.push(() => void h.remove()));
    } else {
      const alConectar = () => void sincronizar();
      window.addEventListener('online', alConectar);
      quitar.push(() => window.removeEventListener('online', alConectar));
    }
    return () => {
      for (const f of quitar) f();
    };
  }, []);

  return null;
}
