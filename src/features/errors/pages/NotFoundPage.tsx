/**
 * Página para rutas inexistentes.
 */
import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/shared/EmptyState';

/**
 * Estado vacío con enlace de regreso al inicio.
 */
export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm items-center px-5">
      <EmptyState
        className="w-full"
        icono={Compass}
        titulo="Esta página no existe"
        descripcion="Puede que el enlace esté mal escrito o que la sección aún no esté disponible."
        accion={
          <Link to="/" className="font-semibold text-acento text-sm">
            Volver al inicio
          </Link>
        }
      />
    </main>
  );
}
