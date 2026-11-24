/**
 * Conteo de efectivo por denominación (arqueo): el usuario indica cuántos billetes y monedas de
 * cada valor tiene y se calcula el total en centavos. Con ese total se ajusta el saldo de la
 * cuenta de efectivo. Denominaciones del dólar estadounidense (moneda base de la app).
 */

/** Billete o moneda de un valor dado. */
export interface Denominacion {
  /** Identificador único: el billete de $1 y la moneda de $1 valen lo mismo pero son distintos. */
  id: string;
  centavos: number;
  etiqueta: string;
  tipo: 'billete' | 'moneda';
}

/** Denominaciones en circulación del dólar, de mayor a menor. */
export const DENOMINACIONES_USD: readonly Denominacion[] = [
  { id: 'b10000', centavos: 10_000, etiqueta: '$100', tipo: 'billete' },
  { id: 'b5000', centavos: 5_000, etiqueta: '$50', tipo: 'billete' },
  { id: 'b2000', centavos: 2_000, etiqueta: '$20', tipo: 'billete' },
  { id: 'b1000', centavos: 1_000, etiqueta: '$10', tipo: 'billete' },
  { id: 'b500', centavos: 500, etiqueta: '$5', tipo: 'billete' },
  { id: 'b200', centavos: 200, etiqueta: '$2', tipo: 'billete' },
  { id: 'b100', centavos: 100, etiqueta: '$1', tipo: 'billete' },
  { id: 'm100', centavos: 100, etiqueta: '$1', tipo: 'moneda' },
  { id: 'm50', centavos: 50, etiqueta: '50¢', tipo: 'moneda' },
  { id: 'm25', centavos: 25, etiqueta: '25¢', tipo: 'moneda' },
  { id: 'm10', centavos: 10, etiqueta: '10¢', tipo: 'moneda' },
  { id: 'm5', centavos: 5, etiqueta: '5¢', tipo: 'moneda' },
  { id: 'm1', centavos: 1, etiqueta: '1¢', tipo: 'moneda' },
];

/** Cantidad de piezas por id de denominación. */
export type Conteo = Readonly<Record<string, number>>;

/** Máximo de piezas por denominación (evita errores de tipeo absurdos). */
const MAX_PIEZAS = 9_999;

/**
 * Total del conteo en centavos. Ignora ids desconocidos y cantidades inválidas.
 *
 * @example totalConteo({ b2000: 3, m25: 4 }) → 6_100 ($61.00)
 */
export function totalConteo(conteo: Conteo, denominaciones = DENOMINACIONES_USD): number {
  return denominaciones.reduce((total, d) => total + d.centavos * cantidadValida(conteo[d.id]), 0);
}

/** Cantidad de piezas (billetes + monedas) del conteo. */
export function piezasConteo(conteo: Conteo, denominaciones = DENOMINACIONES_USD): number {
  return denominaciones.reduce((total, d) => total + cantidadValida(conteo[d.id]), 0);
}

/**
 * Devuelve un conteo nuevo con la cantidad de una denominación cambiada en `delta`
 * (nunca baja de 0 ni pasa del máximo).
 */
export function cambiarCantidad(conteo: Conteo, id: string, delta: number): Conteo {
  return fijarCantidad(conteo, id, cantidadValida(conteo[id]) + delta);
}

/** Devuelve un conteo nuevo con la cantidad de una denominación fijada (limitada a 0–9,999). */
export function fijarCantidad(conteo: Conteo, id: string, cantidad: number): Conteo {
  return { ...conteo, [id]: cantidadValida(cantidad) };
}

/** Normaliza una cantidad: entero entre 0 y el máximo; cualquier otra cosa cuenta como 0. */
function cantidadValida(valor: number | undefined): number {
  if (valor === undefined || !Number.isFinite(valor)) return 0;
  return Math.min(MAX_PIEZAS, Math.max(0, Math.trunc(valor)));
}
