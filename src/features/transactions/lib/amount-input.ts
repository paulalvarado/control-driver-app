/**
 * Lógica del teclado numérico para escribir montos (sin dependencias de React, para poder
 * probarla de forma aislada).
 */
import { LOCALE } from '@/lib/money';

/** Teclas del teclado numérico; "borrar" elimina el último carácter. */
export const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'borrar'] as const;
export type Tecla = (typeof TECLAS)[number];

/** Máximo de dígitos enteros permitidos (hasta 9,999,999.99). */
const MAX_ENTEROS = 7;

/** Separador de miles sin decimales, p. ej. 1234 → "1,234". */
const formatoEnteros = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/**
 * Aplica una tecla al texto del monto respetando: un solo punto, máximo dos decimales,
 * sin ceros a la izquierda y un límite de dígitos enteros.
 *
 * @param actual Texto actual del monto, por ejemplo "12.5".
 * @param tecla Tecla presionada.
 * @returns El nuevo texto del monto.
 */
export function aplicarTecla(actual: string, tecla: Tecla): string {
  if (tecla === 'borrar') return actual.slice(0, -1);
  if (tecla === '.') return actual.includes('.') ? actual : `${actual || '0'}.`;

  const [enteros = '', decimales] = actual.split('.');
  if (decimales !== undefined) return decimales.length >= 2 ? actual : actual + tecla;
  if (enteros === '0') return tecla; // evita "05"
  return enteros.length >= MAX_ENTEROS ? actual : actual + tecla;
}

/**
 * Convierte centavos al texto que entiende el teclado (para editar un monto existente):
 * 125000 → "1250", 1250 → "12.5", 1205 → "12.05".
 */
export function centavosATexto(centavos: number): string {
  const enteros = Math.floor(centavos / 100);
  const resto = centavos % 100;
  if (resto === 0) return String(enteros);
  return `${enteros}.${String(resto).padStart(2, '0').replace(/0$/, '')}`;
}

/**
 * Muestra el monto tal como se está escribiendo, con símbolo y separador de miles, pero sin
 * completar decimales: "" → "$0", "1234." → "$1,234.", "12.5" → "$12.5".
 *
 * @param texto Texto del monto en edición.
 * @param simbolo Símbolo de la moneda.
 */
export function formatearMontoEnEdicion(texto: string, simbolo = '$'): string {
  if (!texto) return `${simbolo}0`;
  const [enteros = '0', decimales] = texto.split('.');
  const parteEntera = formatoEnteros.format(Number(enteros || '0'));
  return decimales === undefined ? `${simbolo}${parteEntera}` : `${simbolo}${parteEntera}.${decimales}`;
}
