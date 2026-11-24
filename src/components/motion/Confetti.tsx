/**
 * Confeti ligero para celebrar (meta cumplida). Son pocas piezas animadas solo con transform y
 * opacity; no bloquea la interacción (`pointer-events-none`). Con "reducir movimiento" Motion
 * quita los desplazamientos y queda un fundido breve.
 */
import { m } from 'motion/react';
import { useMemo } from 'react';

/** Colores de las piezas (tokens del diseño Noche). */
const COLORES = ['var(--color-acento)', 'var(--color-alerta)', 'var(--color-serie-neutra)', 'var(--color-gasto)'];

/** Cantidad de piezas: suficiente para notarse sin pesar. */
const PIEZAS = 22;

/**
 * Explosión de confeti desde el centro del contenedor padre (que debe ser `relative`).
 * Cambiar `disparo` vuelve a lanzar la animación.
 */
export function Confetti({ disparo }: { disparo: number }) {
  // Trayectorias pseudoaleatorias fijas por disparo.
  const piezas = useMemo(
    () =>
      Array.from({ length: PIEZAS }, (_, i) => {
        const angulo = (i / PIEZAS) * Math.PI * 2 + (disparo % 7) * 0.3;
        const distancia = 90 + ((i * 37 + disparo * 13) % 70);
        return {
          x: Math.cos(angulo) * distancia,
          y: Math.sin(angulo) * distancia - 30,
          rotar: ((i * 53) % 360) - 180,
          color: COLORES[i % COLORES.length],
          ancho: i % 3 === 0 ? 10 : 6,
        };
      }),
    [disparo],
  );

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {piezas.map((p, i) => (
        <m.span
          // biome-ignore lint/suspicious/noArrayIndexKey: piezas fijas; la clave incluye el disparo para reiniciar.
          key={`${disparo}-${i}`}
          className="absolute h-2.5 rounded-[2px]"
          style={{ width: p.ancho, backgroundColor: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 60], opacity: [1, 1, 0], rotate: p.rotar, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], times: [0, 0.55, 1] }}
        />
      ))}
    </div>
  );
}
