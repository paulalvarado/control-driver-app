/**
 * Integración de notificaciones mientras la app está abierta:
 * - Si el permiso ya está concedido, vuelve a registrar el token al abrir la app (los tokens
 *   pueden rotar y así la API sabe que el dispositivo sigue activo).
 * - Web: el service worker muestra la notificación y avisa con `PUSH_RECIBIDO`; aquí se
 *   refrescan los datos.
 * - Android: al tocar una notificación se abre su pantalla (`data.url`).
 * No renderiza nada.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { escucharToquesNativos, permisoConcedido, pushDisponible, registrarDispositivo } from '@/lib/push';
import { claves } from '@/lib/query-keys';

/** Mensaje que envía `src/sw.ts` a las ventanas al recibir un push. */
interface MensajePushRecibido {
  type: 'PUSH_RECIBIDO';
  datos: Record<string, string | undefined>;
}

/**
 * Componente sin interfaz; se monta una vez dentro del AppShell (solo con sesión iniciada).
 */
export function PushListener() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Refresco silencioso del token: si falla no se interrumpe nada.
  useEffect(() => {
    void (async () => {
      try {
        if ((await pushDisponible()) && (await permisoConcedido())) await registrarDispositivo(false);
      } catch {
        // Sin conexión o sin soporte: se intenta en la próxima apertura.
      }
    })();
  }, []);

  // Refresco de datos y apertura de pantallas.
  useEffect(() => {
    const refrescar = () => {
      queryClient.invalidateQueries({ queryKey: claves.notificaciones });
      queryClient.invalidateQueries({ queryKey: claves.dashboard });
    };
    let quitarNativo: (() => void) | undefined;
    void escucharToquesNativos((ruta) => navigate(ruta), refrescar).then((f) => {
      quitarNativo = f;
    });

    if (!('serviceWorker' in navigator)) return () => quitarNativo?.();
    const alRecibir = (evento: MessageEvent<MensajePushRecibido>) => {
      if (evento.data?.type === 'PUSH_RECIBIDO') refrescar();
    };
    navigator.serviceWorker.addEventListener('message', alRecibir);
    return () => {
      navigator.serviceWorker.removeEventListener('message', alRecibir);
      quitarNativo?.();
    };
  }, [queryClient, navigate]);

  return null;
}
