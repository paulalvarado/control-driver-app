/**
 * Pruebas del conteo de efectivo por denominación.
 */
import { describe, expect, it } from 'vitest';
import { cambiarCantidad, fijarCantidad, piezasConteo, totalConteo } from './cash-count';

describe('conteo de efectivo', () => {
  it('suma billetes y monedas en centavos', () => {
    expect(totalConteo({ b2000: 3, m25: 4 })).toBe(6_100);
    // El billete y la moneda de $1 se cuentan por separado.
    expect(totalConteo({ b100: 2, m100: 1, m1: 7 })).toBe(307);
    expect(totalConteo({})).toBe(0);
    expect(piezasConteo({ b2000: 3, m25: 4 })).toBe(7);
  });

  it('ignora cantidades inválidas e ids desconocidos', () => {
    expect(totalConteo({ b2000: -2, b1000: Number.NaN, x: 5, m5: 2.9 })).toBe(10);
  });

  it('cambia cantidades sin bajar de cero ni mutar el original', () => {
    const original = { b500: 1 };
    const menos = cambiarCantidad(original, 'b500', -3);
    expect(menos.b500).toBe(0);
    expect(original.b500).toBe(1);
    expect(cambiarCantidad({}, 'm10', 1)).toEqual({ m10: 1 });
    expect(fijarCantidad({}, 'b10000', 100_000).b10000).toBe(9_999);
  });
});
