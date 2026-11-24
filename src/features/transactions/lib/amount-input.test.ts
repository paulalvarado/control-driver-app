/**
 * Pruebas del teclado numérico del alta rápida: construcción y formato del monto.
 */
import { describe, expect, it } from 'vitest';
import { aplicarTecla, centavosATexto, formatearMontoEnEdicion, type Tecla } from './amount-input';

/** Aplica una secuencia de teclas desde un monto vacío. */
const escribir = (...teclas: Tecla[]) => teclas.reduce(aplicarTecla, '');

describe('aplicarTecla', () => {
  it('construye montos dígito a dígito', () => {
    expect(escribir('1', '2', '.', '5', '0')).toBe('12.50');
  });

  it('limita a dos decimales y un solo punto', () => {
    expect(escribir('1', '.', '2', '3', '4')).toBe('1.23');
    expect(escribir('1', '.', '.', '5')).toBe('1.5');
  });

  it('antepone 0 al empezar con punto y evita ceros a la izquierda', () => {
    expect(escribir('.', '5')).toBe('0.5');
    expect(escribir('0', '5')).toBe('5');
  });

  it('borra el último carácter', () => {
    expect(escribir('1', '2', 'borrar')).toBe('1');
    expect(escribir('borrar')).toBe('');
  });

  it('limita los dígitos enteros', () => {
    expect(escribir('9', '9', '9', '9', '9', '9', '9', '9')).toBe('9999999');
  });
});

describe('formatearMontoEnEdicion', () => {
  it('muestra el monto como se escribe', () => {
    expect(formatearMontoEnEdicion('')).toBe('$0');
    expect(formatearMontoEnEdicion('1234')).toBe('$1,234');
    expect(formatearMontoEnEdicion('1234.')).toBe('$1,234.');
    expect(formatearMontoEnEdicion('12.5')).toBe('$12.5');
  });
});

describe('centavosATexto', () => {
  it('convierte centavos al texto del teclado sin ceros sobrantes', () => {
    expect(centavosATexto(125_000)).toBe('1250');
    expect(centavosATexto(1_250)).toBe('12.5');
    expect(centavosATexto(1_205)).toBe('12.05');
    expect(centavosATexto(5)).toBe('0.05');
  });
});
