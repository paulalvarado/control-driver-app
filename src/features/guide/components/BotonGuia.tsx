/**
 * Botón «?» que repite el tutorial de la pantalla actual. Solo aparece si la pantalla tiene uno.
 */
import { CircleHelp } from 'lucide-react';
import { m } from 'motion/react';
import { useLocation } from 'react-router';
import { resorte } from '@/components/motion/variants';
import { cn } from '@/lib/cn';
import { iniciarTour, tourDeRuta } from '../guide';

/**
 * Botón redondo de ayuda.
 */
export function BotonGuia({ className }: { className?: string }) {
  const { pathname } = useLocation();
  const tour = tourDeRuta(pathname);
  if (!tour) return null;
  return (
    <m.button
      type="button"
      aria-label={`Ver tutorial: ${tour.titulo}`}
      title="Ver tutorial de esta pantalla"
      whileTap={{ scale: 0.88 }}
      transition={resorte.presion}
      onClick={() => void iniciarTour(tour.id)}
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-full border border-borde-fuerte bg-superficie text-texto-suave hover:text-acento',
        className,
      )}
    >
      <CircleHelp className="size-5" aria-hidden="true" />
    </m.button>
  );
}
