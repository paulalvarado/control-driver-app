/**
 * Tokens y variantes de animación (Motion). Opción B · Noche: movimiento enérgico con
 * springs de rebote leve. Reglas: animar solo transform/opacity y no pasar de 400 ms.
 * Referencia: docs/ui-ux-y-animaciones.md.
 */
import type { Transition, Variants } from 'motion/react';

/** Duraciones en segundos. */
export const duracion = { rapida: 0.15, base: 0.25, lenta: 0.4 } as const;

/** Curvas de aceleración (mismas que --ease-* en styles/index.css). */
export const curva = {
  salida: [0.22, 1, 0.36, 1],
  rebote: [0.34, 1.56, 0.64, 1],
} as const;

/** Springs reutilizables. */
export const resorte = {
  /** Botones al presionar: respuesta inmediata. */
  presion: { type: 'spring', stiffness: 500, damping: 30 },
  /** Indicadores que se deslizan (barra inferior, segmentados). */
  indicador: { type: 'spring', stiffness: 420, damping: 34 },
  /** Hojas inferiores. */
  hoja: { type: 'spring', stiffness: 320, damping: 32 },
} satisfies Record<string, Transition>;

/**
 * Transición entre páginas. `custom` es la dirección: 1 = avanzar (entra desde la derecha),
 * -1 = retroceder (entra desde la izquierda), 0 = sin dirección (sube levemente).
 */
export const variantesPagina: Variants = {
  inicial: (direccion: number) => ({
    opacity: 0,
    x: direccion * 28,
    y: direccion === 0 ? 12 : 0,
  }),
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    transition: { duration: duracion.base, ease: curva.salida },
  },
  salida: (direccion: number) => ({
    opacity: 0,
    x: direccion * -20,
    transition: { duration: duracion.rapida, ease: curva.salida },
  }),
};

/** Contenedor que escalona la aparición de sus hijos. */
export const variantesEscalonadas: Variants = {
  inicial: {},
  visible: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
};

/** Hijo de un contenedor escalonado: aparece subiendo. */
export const variantesElemento: Variants = {
  inicial: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: duracion.base, ease: curva.salida } },
};

/** Sacudida horizontal para errores (por ejemplo, credenciales incorrectas). */
export const sacudida = {
  x: [0, -8, 8, -6, 6, -3, 0],
  transition: { duration: 0.4 },
};
