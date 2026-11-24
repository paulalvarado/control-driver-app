/**
 * Ganancia neta por día contra la meta del día: barras que crecen desde la base (escalonadas),
 * con una marca horizontal en la meta. Barra en `serie-ingreso` si se cumplió, en `serie-neutra`
 * si no; las pérdidas bajan bajo el cero en `serie-gasto`. Tocar una barra muestra el detalle;
 * hay vista de tabla como alternativa accesible.
 */
import { m } from 'motion/react';
import { useState } from 'react';
import { Money } from '@/components/shared/Money';
import { cn } from '@/lib/cn';
import { etiquetaDia } from '@/lib/dates';
import type { DiaReporte } from '../api';
import { techoEje } from '../lib/scale';

/** Alto del área de barras en px. */
const ALTO = 150;

/**
 * Gráfica de barras diaria.
 */
export function NetDailyChart({ dias }: { dias: DiaReporte[] }) {
  const [indice, setIndice] = useState(dias.length - 1);
  const [verTabla, setVerTabla] = useState(false);
  const maximo = techoEje(Math.max(1, ...dias.map((d) => Math.max(d.netCents, d.targetCents))));
  const minimo = Math.min(0, ...dias.map((d) => d.netCents));
  const rango = maximo - minimo || 1;
  const cero = (maximo / rango) * ALTO;
  const sel = dias[indice] ?? dias.at(-1);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs">
        <div className="flex gap-3 text-apagado">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-serie-ingreso" /> Meta cumplida
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-serie-neutra" /> No cumplida
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-texto-suave" /> Meta
          </span>
        </div>
        <button type="button" onClick={() => setVerTabla((v) => !v)} className="font-medium text-acento">
          {verTabla ? 'Gráfica' : 'Tabla'}
        </button>
      </div>

      {verTabla ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-apagado text-xs">
              <th className="py-1 text-left font-medium">Día</th>
              <th className="py-1 text-right font-medium">Ganancia</th>
              <th className="py-1 text-right font-medium">Meta</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((d) => (
              <tr key={d.date} className="border-borde border-t">
                <td className="py-1.5">{etiquetaDia(d.date)}</td>
                <td className="py-1.5 text-right">
                  <Money centavos={d.netCents} />
                </td>
                <td className="py-1.5 text-right text-apagado">
                  <Money centavos={d.targetCents} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <>
          <div
            className="relative flex items-stretch gap-[2px]"
            style={{ height: ALTO }}
            role="img"
            aria-label="Ganancia neta por día"
          >
            <span
              className="absolute inset-x-0 border-borde-fuerte border-t"
              style={{ top: cero }}
              aria-hidden="true"
            />
            {dias.map((d, i) => {
              const alto = (Math.abs(d.netCents) / rango) * ALTO;
              const negativo = d.netCents < 0;
              return (
                <button
                  key={d.date}
                  type="button"
                  aria-label={`${etiquetaDia(d.date)}: ganancia ${(d.netCents / 100).toFixed(2)}`}
                  onClick={() => setIndice(i)}
                  className={cn('relative flex-1 rounded-sm', i === indice && 'bg-superficie-2')}
                >
                  <m.span
                    className={cn(
                      'absolute inset-x-[15%] rounded-[3px]',
                      negativo ? 'bg-serie-gasto' : d.met ? 'bg-serie-ingreso' : 'bg-serie-neutra',
                      negativo ? 'origin-top' : 'origin-bottom',
                    )}
                    style={negativo ? { top: cero, height: alto } : { top: cero - alto, height: alto }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 30) * 0.015 }}
                  />
                  {d.targetCents > 0 && (
                    <span
                      className="absolute inset-x-0 h-0.5 bg-texto-suave/80"
                      style={{ top: cero - (d.targetCents / rango) * ALTO }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {sel && (
            <div className="flex items-baseline justify-between rounded-xl bg-superficie-2 px-3 py-2 text-sm">
              <span className="text-texto-suave">{etiquetaDia(sel.date)}</span>
              <span>
                <Money centavos={sel.netCents} className="cifras font-semibold" />
                {sel.targetCents > 0 && (
                  <span className="text-apagado">
                    {' '}
                    de <Money centavos={sel.targetCents} />
                  </span>
                )}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
