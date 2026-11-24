/**
 * Estado local del modo trabajo (Zustand, persistido en este teléfono).
 *
 * Se guarda aquí, y no solo en la API, porque el modo trabajo debe seguir funcionando sin
 * señal: la jornada y el viaje activos, la distancia medida localmente y el último punto.
 * La API recibe todo por la cola de salida (`lib/outbox.ts`).
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Plataforma del viaje. */
export type Plataforma = 'indriver' | 'private' | 'other';

/** Estado del GPS que se muestra al usuario. */
export type EstadoGps = 'apagado' | 'buscando' | 'ok' | 'sin-permiso' | 'error';

interface EstadoTrabajo {
  /** Jornada activa (modo trabajo encendido). */
  jornada: { clientId: string; startedAt: string } | null;
  /** Viaje con pasajero en curso. */
  viaje: { clientId: string; startedAt: string; platform: Plataforma } | null;
  /** Distancia medida en el teléfono durante la jornada y el viaje (respaldo sin señal). */
  distanciaJornadaM: number;
  distanciaViajeM: number;
  /** Último punto válido. */
  ultimoPunto: { lat: number; lng: number; accuracyM: number; tiempo: number } | null;
  estadoGps: EstadoGps;
  /** Elementos que faltan por enviar a la API. */
  pendientes: number;

  iniciarJornada: (jornada: { clientId: string; startedAt: string }) => void;
  terminarJornada: () => void;
  iniciarViaje: (viaje: { clientId: string; startedAt: string; platform: Plataforma }) => void;
  terminarViaje: () => void;
  /** Suma distancia y guarda el último punto. */
  registrarPunto: (punto: NonNullable<EstadoTrabajo['ultimoPunto']>, avanceM: number) => void;
  setEstadoGps: (estado: EstadoGps) => void;
  setPendientes: (n: number) => void;
}

export const useTrabajoStore = create<EstadoTrabajo>()(
  persist(
    (set) => ({
      jornada: null,
      viaje: null,
      distanciaJornadaM: 0,
      distanciaViajeM: 0,
      ultimoPunto: null,
      estadoGps: 'apagado',
      pendientes: 0,
      iniciarJornada: (jornada) =>
        set({
          jornada,
          viaje: null,
          distanciaJornadaM: 0,
          distanciaViajeM: 0,
          ultimoPunto: null,
          estadoGps: 'buscando',
        }),
      terminarJornada: () => set({ jornada: null, viaje: null, estadoGps: 'apagado' }),
      iniciarViaje: (viaje) => set({ viaje, distanciaViajeM: 0 }),
      terminarViaje: () => set({ viaje: null }),
      registrarPunto: (punto, avanceM) =>
        set((s) => ({
          ultimoPunto: punto,
          estadoGps: 'ok',
          distanciaJornadaM: s.distanciaJornadaM + avanceM,
          distanciaViajeM: s.viaje ? s.distanciaViajeM + avanceM : s.distanciaViajeM,
        })),
      setEstadoGps: (estadoGps) => set({ estadoGps }),
      setPendientes: (pendientes) => set({ pendientes }),
    }),
    {
      name: 'cd-modo-trabajo',
      partialize: (s) => ({
        jornada: s.jornada,
        viaje: s.viaje,
        distanciaJornadaM: s.distanciaJornadaM,
        distanciaViajeM: s.distanciaViajeM,
        ultimoPunto: s.ultimoPunto,
      }),
    },
  ),
);
