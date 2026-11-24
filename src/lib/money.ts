/**
 * Utilidades de dinero. Regla del proyecto: los montos viajan y se guardan como ENTEROS en
 * centavos; solo se convierten a texto al mostrarse.
 */

/** Configuración regional para formatear montos y fechas. */
export const LOCALE = 'es-US';

/** Moneda base por defecto (configurable en Ajustes en fases posteriores). */
export const MONEDA_BASE = 'USD';

/** Cache de formateadores por combinación moneda/signo (crearlos es costoso). */
const formateadores = new Map<string, Intl.NumberFormat>();

function formateador(moneda: string, conSigno: boolean): Intl.NumberFormat {
  const clave = `${moneda}:${conSigno}`;
  let f = formateadores.get(clave);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: moneda,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      signDisplay: conSigno ? 'exceptZero' : 'auto',
    });
    formateadores.set(clave, f);
  }
  return f;
}

/**
 * Formatea centavos como moneda: `formatearDinero(123456)` → `"$1,234.56"`.
 *
 * @param centavos Monto entero en centavos (puede ser negativo).
 * @param opciones.moneda Código ISO 4217; por defecto la moneda base.
 * @param opciones.conSigno Si es true, antepone "+" a los positivos (útil para ingresos).
 */
export function formatearDinero(
  centavos: number,
  { moneda = MONEDA_BASE, conSigno = false }: { moneda?: string; conSigno?: boolean } = {},
): string {
  return formateador(moneda, conSigno).format(centavos / 100);
}

/**
 * Convierte el texto que escribe el usuario a centavos. Acepta "12", "12.5", "12.50" y
 * separadores de miles con coma ("1,234.56").
 *
 * @returns Centavos enteros, o `null` si el texto no es un monto válido.
 */
export function textoACentavos(texto: string): number | null {
  const limpio = texto.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(limpio)) return null;
  const [enteros = '0', decimales = ''] = limpio.split('.');
  return Number(enteros) * 100 + Number(decimales.padEnd(2, '0'));
}

/** Formateador compacto para ejes de gráficas: 125000 centavos → "$1.3K". */
const formatoCompacto = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: MONEDA_BASE,
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * Monto abreviado para ejes y etiquetas pequeñas: `formatearCompacto(125000)` → `"$1.3K"`.
 */
export function formatearCompacto(centavos: number): string {
  return formatoCompacto.format(centavos / 100);
}
