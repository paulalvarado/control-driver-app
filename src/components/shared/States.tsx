/**
 * Estados de carga y error reutilizables para listas y páginas.
 */
import { CircleAlert, RotateCw } from 'lucide-react';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';

/**
 * Filas de carga con la forma de una lista (ícono + dos líneas + monto).
 */
export function ListSkeleton({ filas = 4 }: { filas?: number }) {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {Array.from({ length: filas }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: filas de relleno estáticas.
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-[42px] rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

/**
 * Mensaje de error con botón para reintentar.
 */
export function ErrorState({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[20px] bg-peligro/10 px-5 py-6 text-center">
      <CircleAlert className="size-6 text-peligro" aria-hidden="true" />
      <p className="text-sm text-texto-suave">{mensaje}</p>
      {onReintentar && (
        <Button variante="secundario" icono={<RotateCw className="size-4" />} onClick={onReintentar}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
