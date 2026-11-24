/**
 * Logo de la app (mismo dibujo que public/favicon.svg), en SVG en línea para heredar tamaño.
 */
import { cn } from '@/lib/cn';

/**
 * Ícono de la marca. Es decorativo salvo que se le pase `titulo`.
 */
export function Logo({ className, titulo }: { className?: string; titulo?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      className={cn('size-12', className)}
      role={titulo ? 'img' : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
    >
      <rect width="512" height="512" rx="112" fill="var(--color-fondo)" />
      <rect
        x="56"
        y="56"
        width="400"
        height="400"
        rx="88"
        fill="var(--color-superficie)"
        stroke="var(--color-borde-fuerte)"
        strokeWidth="8"
      />
      <path
        d="M136 336 L216 256 L272 304 L376 184 M312 184 H376 V248"
        fill="none"
        stroke="var(--color-acento)"
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
