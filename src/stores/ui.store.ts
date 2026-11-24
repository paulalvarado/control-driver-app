/**
 * Estado global de la interfaz (no del servidor) con Zustand.
 * Los datos del servidor viven en TanStack Query; aquí solo va lo que es puramente visual o
 * preferencias locales del dispositivo.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Movimiento, TipoMovimiento } from '@/features/transactions/api';

export type { TipoMovimiento };

/** Valores con los que se abre el alta rápida. */
export interface PrecargaAltaRapida {
  toAccountId?: number;
  description?: string;
}

interface EstadoUi {
  /** Si la hoja de alta/edición de movimientos está abierta. */
  altaRapidaAbierta: boolean;
  /** Tipo preseleccionado al abrir el alta rápida. */
  tipoAltaRapida: TipoMovimiento;
  /** Datos precargados al abrir el alta rápida (p. ej. la recarga de inDriver). */
  precargaAltaRapida: PrecargaAltaRapida | null;
  /** Movimiento que se está editando (null = alta nueva). */
  movimientoEnEdicion: Movimiento | null;
  /** Última cuenta usada; se recuerda en este dispositivo para el siguiente registro. */
  ultimaCuentaId: number | null;

  /** Si la hoja de acciones rápidas (botón +) está abierta. */
  accionesAbiertas: boolean;
  /** Hoja global abierta desde las acciones rápidas. */
  hojaGlobal: 'repostaje' | 'viaje-manual' | null;
  setAccionesAbiertas: (abiertas: boolean) => void;
  setHojaGlobal: (hoja: EstadoUi['hojaGlobal']) => void;
  /** Abre el alta rápida, opcionalmente con un tipo preseleccionado y valores precargados. */
  abrirAltaRapida: (tipo?: TipoMovimiento, precarga?: PrecargaAltaRapida) => void;
  /** Abre la hoja para editar un movimiento existente. */
  editarMovimiento: (movimiento: Movimiento) => void;
  /** Cierra la hoja. */
  cerrarAltaRapida: () => void;
  /** Guarda la última cuenta usada. */
  recordarCuenta: (id: number) => void;
}

export const useUiStore = create<EstadoUi>()(
  persist(
    (set) => ({
      altaRapidaAbierta: false,
      accionesAbiertas: false,
      hojaGlobal: null,
      setAccionesAbiertas: (accionesAbiertas) => set({ accionesAbiertas }),
      setHojaGlobal: (hojaGlobal) => set({ hojaGlobal, accionesAbiertas: false }),
      tipoAltaRapida: 'expense',
      precargaAltaRapida: null,
      movimientoEnEdicion: null,
      ultimaCuentaId: null,
      abrirAltaRapida: (tipo = 'expense', precarga) =>
        set({
          accionesAbiertas: false,
          altaRapidaAbierta: true,
          tipoAltaRapida: tipo,
          precargaAltaRapida: precarga ?? null,
          movimientoEnEdicion: null,
        }),
      editarMovimiento: (movimiento) =>
        set({ altaRapidaAbierta: true, tipoAltaRapida: movimiento.type, movimientoEnEdicion: movimiento }),
      cerrarAltaRapida: () => set({ altaRapidaAbierta: false }),
      recordarCuenta: (id) => set({ ultimaCuentaId: id }),
    }),
    {
      name: 'cd-ui',
      // Solo se persiste la preferencia; el estado de la hoja no debe sobrevivir a una recarga.
      partialize: (estado) => ({ ultimaCuentaId: estado.ultimaCuentaId }),
    },
  ),
);
