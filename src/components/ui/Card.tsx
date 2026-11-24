/**
 * Tarjeta base y encabezado de sección, para mantener el mismo espaciado en todas las pantallas.
 */
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Contenedor con fondo de superficie, borde y esquinas de 20 px.
 */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-[20px] border border-borde bg-superficie p-4', className)} {...props} />;
}

/**
 * Título de sección con acción opcional a la derecha (p. ej. "Ver todo").
 */
export function SectionTitle({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-bold font-display text-[17px]">{children}</h2>
      {accion}
    </div>
  );
}
