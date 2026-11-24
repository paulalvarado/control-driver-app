/**
 * Anillos de metas (día, semana, mes) en ganancia neta. Cada anillo es un arco SVG que crece
 * con `pathLength` desde 0 hasta el avance; al cumplir la meta del día se lanza confeti y una
 * vibración corta. Debajo, la leyenda con lo ganado y la meta de cada periodo.
 */
import { CircleCheck, Flame } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { Confetti } from '@/components/motion/Confetti';
import { Money } from '@/components/shared/Money';
import type { ProgresoMeta, ResumenMetas } from '../api';

/** Medidas del SVG: tres anillos concéntricos. */
const TAMANO = 232;
const GROSOR = 15;
const SEPARACION = 6;

/** Definición de cada anillo (de afuera hacia adentro). */
const ANILLOS = [
  { clave: 'day', etiqueta: 'Hoy', color: 'var(--color-acento)' },
  { clave: 'week', etiqueta: 'Semana', color: 'var(--color-serie-neutra)' },
  { clave: 'month', etiqueta: 'Mes', color: 'var(--color-serie-ingreso)' },
] as const;

/** Fracción 0–1 de avance (0 si no hay meta). */
function fraccion(p: ProgresoMeta) {
  if (p.targetCents <= 0) return p.achievedCents > 0 ? 1 : 0;
  return Math.max(0, Math.min(1, p.achievedCents / p.targetCents));
}

/** Vibración háptica corta si el dispositivo la soporta (Android). */
function vibrar() {
  if ('vibrate' in navigator) navigator.vibrate?.([12, 40, 18]);
}

/**
 * Anillos con el monto que falta hoy al centro.
 */
export function GoalRings({ metas }: { metas: ResumenMetas }) {
  const centro = TAMANO / 2;
  const cumplidaHoy = metas.isWorkDay && metas.day.met;

  // Confeti solo cuando la meta del día pasa de "no cumplida" a "cumplida" con la app abierta.
  const [disparo, setDisparo] = useState(0);
  const cumplidaAntes = useRef(cumplidaHoy);
  useEffect(() => {
    if (cumplidaHoy && !cumplidaAntes.current) {
      setDisparo((d) => d + 1);
      vibrar();
    }
    cumplidaAntes.current = cumplidaHoy;
  }, [cumplidaHoy]);

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: TAMANO, height: TAMANO }}>
        <svg
          viewBox={`0 0 ${TAMANO} ${TAMANO}`}
          className="-rotate-90 size-full"
          role="img"
          aria-label={`Meta de hoy ${Math.round(fraccion(metas.day) * 100)} %, semana ${Math.round(fraccion(metas.week) * 100)} %, mes ${Math.round(fraccion(metas.month) * 100)} %`}
        >
          {ANILLOS.map((anillo, i) => {
            const radio = centro - GROSOR / 2 - i * (GROSOR + SEPARACION);
            const avance = fraccion(metas[anillo.clave]);
            return (
              <g key={anillo.clave}>
                <circle
                  cx={centro}
                  cy={centro}
                  r={radio}
                  fill="none"
                  stroke={anillo.color}
                  strokeOpacity={0.16}
                  strokeWidth={GROSOR}
                />
                <m.circle
                  cx={centro}
                  cy={centro}
                  r={radio}
                  fill="none"
                  stroke={anillo.color}
                  strokeWidth={GROSOR}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: avance, opacity: avance === 0 ? 0 : 1 }}
                  transition={{ type: 'spring', stiffness: 60, damping: 16, delay: 0.15 + i * 0.12 }}
                />
              </g>
            );
          })}
        </svg>

        {/* Centro: lo que falta hoy, día libre o meta cumplida */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-16 text-center">
          <AnimatePresence mode="wait" initial={false}>
            {!metas.hasGoal ? (
              <m.p key="sin-meta" className="text-apagado text-sm" exit={{ opacity: 0 }}>
                Define tu meta del mes
              </m.p>
            ) : !metas.isWorkDay ? (
              <m.div key="libre" exit={{ opacity: 0 }}>
                <p className="text-apagado text-xs">Hoy es día libre</p>
                <AnimatedMoney centavos={metas.day.achievedCents} className="cifras block font-bold text-2xl" />
                <p className="text-apagado text-xs">ganado hoy</p>
              </m.div>
            ) : cumplidaHoy ? (
              <m.div
                key="cumplida"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 14 }}
                className="flex flex-col items-center"
              >
                <CircleCheck className="size-7 text-acento" aria-hidden="true" />
                <p className="font-bold font-display text-sm">¡Meta cumplida!</p>
                <p className="text-apagado text-xs">
                  +<Money centavos={metas.day.achievedCents - metas.day.targetCents} /> extra
                </p>
              </m.div>
            ) : (
              <m.div key="falta" exit={{ opacity: 0 }}>
                <p className="text-apagado text-xs">Falta hoy</p>
                <AnimatedMoney
                  centavos={metas.day.remainingCents}
                  className="cifras block font-bold text-[28px] leading-tight tracking-tight"
                />
                <p className="text-apagado text-xs">
                  de <Money centavos={metas.day.targetCents} />
                </p>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        {disparo > 0 && <Confetti disparo={disparo} />}
      </div>

      {/* Leyenda */}
      <ul className="grid w-full grid-cols-3 gap-2">
        {ANILLOS.map((anillo) => {
          const p = metas[anillo.clave];
          return (
            <li key={anillo.clave} className="rounded-2xl bg-superficie px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-apagado text-xs">
                <span className="size-2 rounded-full" style={{ backgroundColor: anillo.color }} aria-hidden="true" />
                {anillo.etiqueta}
              </p>
              <AnimatedMoney centavos={p.achievedCents} className="cifras block font-bold text-[15px]" />
              <p className="cifras text-[11px] text-apagado">
                de <Money centavos={p.targetCents} />
              </p>
            </li>
          );
        })}
      </ul>

      {metas.streak > 0 && (
        <m.p
          key={metas.streak}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-alerta/15 px-3 py-1.5 font-semibold text-alerta text-xs"
        >
          <Flame className="size-4" aria-hidden="true" />
          {metas.streak === 1 ? '1 día cumpliendo la meta' : `${metas.streak} días seguidos cumpliendo la meta`}
        </m.p>
      )}
    </div>
  );
}
