/**
 * Gasto por categoría como barras horizontales ordenadas de mayor a menor (mejor que una dona
 * para comparar magnitudes). Una sola serie: un solo color; el nombre y el monto van en texto.
 */
import { m } from 'motion/react';
import { CategoryIcon } from '@/components/shared/CategoryIcon';
import { Money } from '@/components/shared/Money';
import type { CategoriaReporte } from '../api';
import { agruparResto } from '../lib/scale';

/** Máximo de barras visibles (el resto se agrupa en "Otras"). */
const MAX_BARRAS = 8;

/**
 * Lista de barras con ícono, nombre, monto y porcentaje del total.
 */
export function CategoryBars({ items, totalCents }: { items: CategoriaReporte[]; totalCents: number }) {
  const visibles = agruparResto(items, MAX_BARRAS, (total) => ({
    categoryId: -1,
    name: 'Otras',
    icon: 'circle-ellipsis',
    color: '#9AA3B5',
    totalCents: total,
    count: 0,
    percent: totalCents > 0 ? Math.round((total / totalCents) * 1000) / 10 : 0,
  }));
  const maximo = Math.max(...visibles.map((v) => v.totalCents), 1);

  return (
    <ul className="flex flex-col gap-3.5">
      {visibles.map((c, i) => (
        <li key={c.categoryId} className="flex items-center gap-3">
          <CategoryIcon icono={c.icon} color={c.color} tamano={34} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate font-medium">{c.name}</span>
              <span className="shrink-0 text-texto-suave">
                <Money centavos={c.totalCents} className="font-medium text-texto" />{' '}
                <span className="text-apagado text-xs">{c.percent.toLocaleString('es-US')} %</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-borde/50">
              <m.div
                className="h-full origin-left rounded-full bg-serie-gasto"
                style={{ width: `${(c.totalCents / maximo) * 100}%` }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
