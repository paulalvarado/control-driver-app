/**
 * Envoltura del mapa que lo carga de forma diferida (MapLibre solo se descarga al abrir una
 * pantalla con mapa) y muestra un esqueleto mientras tanto.
 */
import { lazy, Suspense } from 'react';
import { cn } from '@/lib/cn';
import type { MapaBaseProps } from './MapaBase';

const MapaBase = lazy(() => import('./MapaBase'));

/**
 * Mapa con carga diferida. Acepta las mismas props que `MapaBase`.
 */
export function Mapa({ className, ...props }: MapaBaseProps) {
  return (
    <div className={cn('relative overflow-hidden rounded-[20px] border border-borde bg-superficie', className)}>
      <Suspense fallback={<div className="brillo absolute inset-0" aria-hidden="true" />}>
        <MapaBase {...props} />
      </Suspense>
    </div>
  );
}
