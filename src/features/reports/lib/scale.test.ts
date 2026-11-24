/**
 * Pruebas de las escalas de las gráficas.
 */
import { describe, expect, it } from 'vitest';
import { agruparResto, marcasEje, techoEje } from './scale';

describe('techoEje', () => {
  it('redondea al siguiente valor legible', () => {
    expect(techoEje(107_500)).toBe(200_000);
    expect(techoEje(31_270)).toBe(50_000);
    expect(techoEje(2_100)).toBe(2_500);
    expect(techoEje(100_000)).toBe(100_000);
    expect(techoEje(0)).toBe(100);
  });

  it('marca cero, la mitad y el techo', () => {
    expect(marcasEje(50_000)).toEqual([0, 25_000, 50_000]);
  });
});

describe('agruparResto', () => {
  it('junta el resto de categorías en "Otras"', () => {
    const items = [5, 4, 3, 2, 1].map((n) => ({ name: `c${n}`, totalCents: n }));
    const agrupado = agruparResto(items, 3, (total) => ({ name: 'Otras', totalCents: total }));
    expect(agrupado.map((i) => [i.name, i.totalCents])).toEqual([
      ['c5', 5],
      ['c4', 4],
      ['Otras', 6],
    ]);
    expect(agruparResto(items, 10, (t) => ({ name: 'x', totalCents: t }))).toHaveLength(5);
  });
});
