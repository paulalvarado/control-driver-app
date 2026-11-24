/**
 * Ícono redondo de categoría (o cuenta) con su color de fondo translúcido.
 */
import { cn } from '@/lib/cn';
import { iconoPorNombre } from '@/lib/icons';

interface CategoryIconProps {
  icono: string | null | undefined;
  color: string | null | undefined;
  /** Tamaño del contenedor en px (el ícono ocupa ~45 %). */
  tamano?: number;
  className?: string;
}

/**
 * Círculo con el ícono de lucide en el color de la categoría.
 */
export function CategoryIcon({ icono, color, tamano = 42, className }: CategoryIconProps) {
  const Icono = iconoPorNombre(icono);
  const tono = color ?? '#9AA3B5';
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center rounded-full', className)}
      style={{ width: tamano, height: tamano, backgroundColor: `${tono}24`, color: tono }}
    >
      <Icono style={{ width: tamano * 0.46, height: tamano * 0.46 }} />
    </span>
  );
}
