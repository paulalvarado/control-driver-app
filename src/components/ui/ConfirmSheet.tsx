/**
 * Confirmación en hoja inferior para acciones importantes (eliminar, archivar…).
 */
import type { ReactNode } from 'react';
import { Button } from './Button';
import { Sheet } from './Sheet';

interface ConfirmSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  onConfirmar: () => void;
  titulo: string;
  descripcion?: ReactNode;
  etiquetaConfirmar?: string;
  /** Muestra el botón de confirmar en estilo destructivo. */
  peligro?: boolean;
  cargando?: boolean;
  /** Contenido adicional (p. ej. un select para reasignar). */
  children?: ReactNode;
}

/**
 * Hoja con descripción y botones Cancelar / Confirmar.
 */
export function ConfirmSheet({
  abierto,
  onCerrar,
  onConfirmar,
  titulo,
  descripcion,
  etiquetaConfirmar = 'Confirmar',
  peligro = false,
  cargando = false,
  children,
}: ConfirmSheetProps) {
  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo={titulo}>
      <div className="flex flex-col gap-5">
        {descripcion && <div className="text-sm text-texto-suave">{descripcion}</div>}
        {children}
        <div className="flex gap-3">
          <Button variante="secundario" tamano="lg" className="flex-1" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button
            variante={peligro ? 'peligro' : 'primario'}
            tamano="lg"
            className="flex-1"
            cargando={cargando}
            onClick={onConfirmar}
          >
            {etiquetaConfirmar}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
