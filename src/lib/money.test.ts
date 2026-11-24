/**
 * Pruebas de las utilidades de dinero: formato de centavos y conversión desde texto.
 */
import { describe, expect, it } from 'vitest';
import { formatearDinero, textoACentavos } from './money';

describe('formatearDinero', () => {
  it('formatea centavos con separador de miles y dos decimales', () => {
    expect(formatearDinero(123456)).toBe('$1,234.56');
    expect(formatearDinero(0)).toBe('$0.00');
    expect(formatearDinero(5)).toBe('$0.05');
  });

  it('muestra el signo cuando se pide', () => {
    expect(formatearDinero(107500, { conSigno: true })).toBe('+$1,075.00');
    expect(formatearDinero(-5820, { conSigno: true })).toBe('-$58.20');
  });
});

describe('textoACentavos', () => {
  it('convierte montos válidos a centavos enteros', () => {
    expect(textoACentavos('12')).toBe(1200);
    expect(textoACentavos('12.5')).toBe(1250);
    expect(textoACentavos('12.50')).toBe(1250);
    expect(textoACentavos('1,234.56')).toBe(123456);
    expect(textoACentavos('0.1')).toBe(10);
  });

  it('rechaza textos inválidos', () => {
    expect(textoACentavos('')).toBeNull();
    expect(textoACentavos('abc')).toBeNull();
    expect(textoACentavos('1.234')).toBeNull();
    expect(textoACentavos('-5')).toBeNull();
  });
});
