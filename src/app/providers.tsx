/**
 * Proveedores globales de la app: datos del servidor (TanStack Query, persistidos en IndexedDB
 * para verlos sin conexión) y animaciones (Motion).
 */
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { del, get, set } from 'idb-keyval';
import { LazyMotion, MotionConfig } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { crearQueryClient } from '@/lib/query-client';

/** Carga diferida de las funcionalidades de Motion (ver lib/motion-features.ts). */
const cargarFuncionesMotion = () => import('@/lib/motion-features').then((modulo) => modulo.default);

/** Clave de la caché en IndexedDB y antigüedad máxima de los datos guardados. */
const CLAVE_CACHE = 'cd-cache-consultas';
const MAX_ANTIGUEDAD_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Persistencia de la caché de consultas en IndexedDB (más capacidad que localStorage y no
 * bloquea el hilo principal). Al abrir sin conexión se muestran los últimos datos conocidos.
 */
const persistidor = createAsyncStoragePersister({
  key: CLAVE_CACHE,
  storage: { getItem: get, setItem: set, removeItem: del },
  throttleTime: 1000,
});

/**
 * Envuelve la app con los proveedores.
 *
 * - `buster`: cambia con cada versión de la app para descartar cachés con formas viejas.
 * - `MotionConfig reducedMotion="user"`: si el sistema pide reducir movimiento, Motion quita
 *   desplazamientos y deja solo fundidos.
 * - `LazyMotion strict`: obliga a usar componentes `m.*` (más livianos que `motion.*`).
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(crearQueryClient);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: persistidor, maxAge: MAX_ANTIGUEDAD_MS, buster: __VERSION_APP__ }}
    >
      <MotionConfig reducedMotion="user">
        <LazyMotion features={cargarFuncionesMotion} strict>
          {children}
        </LazyMotion>
      </MotionConfig>
    </PersistQueryClientProvider>
  );
}
