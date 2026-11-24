/**
 * Mapa en vivo (`/mapa`): posición del vehículo en tiempo real por SSE (`GET /live`), con el
 * marcador deslizándose entre puntos. Sirve sobre todo desde la PC mientras el teléfono trabaja.
 * Si no hay jornada activa, muestra la última posición conocida.
 */
import { ChevronLeft, LocateFixed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Mapa } from '@/components/map/Mapa';
import { Switch } from '@/components/ui/Switch';
import { haceCuanto } from '@/lib/dates';
import { deE7, formatearDistancia } from '@/lib/geo';
import { URL_API } from '@/lib/plataforma';
import { useEstadoTrabajo } from '../api';

/** Posición recibida por el canal en vivo. */
interface PosicionVivo {
  latE7: number;
  lngE7: number;
  recordedAt: string;
  speedCms: number | null;
  bearingDeg: number | null;
}

/**
 * Página del mapa en vivo.
 */
export function LiveMapPage() {
  const estado = useEstadoTrabajo(true);
  const [vivo, setVivo] = useState<PosicionVivo | null>(null);
  const [conectado, setConectado] = useState(false);
  const [seguir, setSeguir] = useState(true);

  // Canal SSE: el navegador reconecta solo si se corta.
  useEffect(() => {
    const fuente = new EventSource(`${URL_API}/live`, { withCredentials: true });
    fuente.addEventListener('open', () => setConectado(true));
    fuente.addEventListener('error', () => setConectado(false));
    fuente.addEventListener('position', (e) => setVivo(JSON.parse((e as MessageEvent<string>).data)));
    fuente.addEventListener('shift', () => estado.refetch());
    fuente.addEventListener('trip', () => estado.refetch());
    return () => fuente.close();
  }, [estado.refetch]);

  const ultimo = vivo ?? estado.data?.lastPoint ?? null;
  const posicion = ultimo
    ? { lng: deE7(ultimo.lngE7), lat: deE7(ultimo.latE7), rumbo: vivo?.bearingDeg ?? null }
    : null;
  const jornada = estado.data?.shift;

  return (
    <div className="flex flex-col gap-4">
      <Link to="/jornada" className="-ml-1 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Jornada
      </Link>
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-apagado text-sm">
            <span
              className={conectado ? 'pulso-vivo size-2 rounded-full bg-acento' : 'size-2 rounded-full bg-apagado'}
              aria-hidden="true"
            />
            {conectado ? 'En vivo' : 'Reconectando…'}
          </p>
          <h1 className="font-bold font-display text-[28px] leading-tight">Mapa en vivo</h1>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <LocateFixed className="size-4 text-apagado" aria-hidden="true" /> Seguir
          <Switch etiqueta="Seguir la posición" activo={seguir} onCambiar={setSeguir} />
        </div>
      </header>

      <Mapa posicion={posicion} seguir={seguir} className="h-[60dvh]" etiqueta="Posición del vehículo en vivo" />

      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="rounded-2xl bg-superficie p-3">
          <p className="text-apagado text-xs">Estado</p>
          <p className="font-semibold">
            {jornada ? (estado.data?.activeTrip ? 'Con pasajero' : 'Trabajando') : 'Apagado'}
          </p>
        </div>
        <div className="rounded-2xl bg-superficie p-3">
          <p className="text-apagado text-xs">Recorrido</p>
          <p className="cifras font-semibold">{jornada ? formatearDistancia(jornada.distanceM) : '—'}</p>
        </div>
        <div className="rounded-2xl bg-superficie p-3">
          <p className="text-apagado text-xs">Último punto</p>
          <p className="font-semibold">{ultimo ? haceCuanto(ultimo.recordedAt) : '—'}</p>
        </div>
      </div>
      {vivo?.speedCms !== null && vivo?.speedCms !== undefined && (
        <p className="text-apagado text-sm">Velocidad: {Math.round((vivo.speedCms / 100) * 3.6)} km/h</p>
      )}
    </div>
  );
}
