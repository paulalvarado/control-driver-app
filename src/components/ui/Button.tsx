/**
 * Botón base de la app con microinteracción de presión (spring) y estado de carga.
 */
import { type HTMLMotionProps, m } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { resorte } from '../motion/variants';

/** Estilos visuales disponibles. */
export type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';
/** Tamaños disponibles (todos con al menos 44 px de alto táctil). */
export type TamanoBoton = 'md' | 'lg';

const estilosVariante: Record<VarianteBoton, string> = {
  primario: 'bg-acento text-acento-tinta font-semibold hover:brightness-105',
  secundario: 'border border-borde-fuerte bg-superficie-2 text-texto font-medium hover:border-apagado/40',
  fantasma: 'bg-transparent text-acento font-medium hover:bg-acento/10',
  peligro: 'border border-peligro/35 bg-peligro/10 text-peligro-suave font-medium hover:bg-peligro/15',
};

const estilosTamano: Record<TamanoBoton, string> = {
  md: 'h-11 px-4 text-sm rounded-xl',
  lg: 'h-[52px] px-5 text-[15px] rounded-2xl',
};

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  /** Muestra un indicador de carga y deshabilita el botón. */
  cargando?: boolean;
  /** Ícono a la izquierda del texto. */
  icono?: ReactNode;
  /** Ocupa todo el ancho disponible. */
  ancho?: boolean;
  children?: ReactNode;
}

/**
 * Botón con variantes de estilo. Se encoge levemente al presionar (scale 0.96).
 */
export function Button({
  variante = 'primario',
  tamano = 'md',
  cargando = false,
  icono,
  ancho = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const deshabilitado = disabled || cargando;

  return (
    <m.button
      type={type}
      disabled={deshabilitado}
      aria-busy={cargando || undefined}
      whileTap={deshabilitado ? undefined : { scale: 0.96 }}
      transition={resorte.presion}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 transition-[filter,background-color,border-color] disabled:cursor-not-allowed disabled:opacity-50',
        estilosVariante[variante],
        estilosTamano[tamano],
        ancho && 'w-full',
        className,
      )}
      {...props}
    >
      {cargando ? <Spinner /> : icono}
      {children}
    </m.button>
  );
}

/** Indicador circular de carga (CSS puro). */
function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  );
}
