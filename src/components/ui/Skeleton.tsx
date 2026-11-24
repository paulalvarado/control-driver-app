/**
 * Bloque de carga con brillo animado por CSS. Se usa en lugar de spinners a pantalla completa.
 */
import { cn } from '@/lib/cn';

/**
 * Rectángulo de carga. Define el tamaño con clases: `<Skeleton className="h-6 w-32" />`.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('brillo rounded-xl', className)} />;
}
