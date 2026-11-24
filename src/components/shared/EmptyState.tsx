/**
 * Estado vacío: explica por qué no hay contenido y ofrece la acción para empezar.
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icono: LucideIcon;
  titulo: string;
  descripcion?: string;
  /** Acción principal (normalmente un Button). */
  accion?: ReactNode;
  className?: string;
}

/**
 * Bloque centrado con ícono, título, descripción y acción opcional.
 */
export function EmptyState({ icono: Icono, titulo, descripcion, accion, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-[20px] border border-borde border-dashed px-6 py-8 text-center',
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-superficie-2 text-apagado">
        <Icono className="size-6" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-[15px]">{titulo}</p>
        {descripcion && <p className="text-apagado text-sm">{descripcion}</p>}
      </div>
      {accion}
    </div>
  );
}
