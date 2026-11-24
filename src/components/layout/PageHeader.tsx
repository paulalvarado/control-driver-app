/**
 * Encabezado estándar de las páginas: título, subtítulo opcional y acciones a la derecha.
 */
import type { ReactNode } from 'react';

interface PageHeaderProps {
  titulo: string;
  subtitulo?: string;
  /** Botones o enlaces alineados a la derecha. */
  acciones?: ReactNode;
}

/**
 * Título de página en Space Grotesk. Usa un único h1 por pantalla.
 */
export function PageHeader({ titulo, subtitulo, acciones }: PageHeaderProps) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        {subtitulo && <p className="text-apagado text-sm">{subtitulo}</p>}
        <h1 className="font-bold font-display text-[28px] leading-tight tracking-tight">{titulo}</h1>
      </div>
      {acciones}
    </header>
  );
}
