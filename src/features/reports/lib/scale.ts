/**
 * Escalas de las gráficas (lógica pura, probada aparte): techo "redondo" del eje y marcas.
 */

/**
 * Techo legible para el eje Y: el siguiente múltiplo de 1, 2, 2.5 o 5 × 10ⁿ por encima del máximo,
 * para que las marcas del eje sean números redondos.
 *
 * @param maximo Valor máximo de los datos (en centavos).
 * @returns Techo del eje (≥ máximo); 100 si no hay datos.
 */
export function techoEje(maximo: number): number {
  if (maximo <= 0) return 100;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  for (const factor of [1, 2, 2.5, 5, 10]) {
    const candidato = factor * potencia;
    if (candidato >= maximo) return candidato;
  }
  return 10 * potencia;
}

/**
 * Marcas del eje Y: 0, la mitad y el techo (tres líneas de guía discretas).
 */
export function marcasEje(techo: number): number[] {
  return [0, techo / 2, techo];
}

/**
 * Agrupa categorías después de las primeras `maximo − 1` en una sola "Otras", para no tener
 * más barras de las que se pueden leer.
 */
export function agruparResto<T extends { totalCents: number }>(
  items: T[],
  maximo: number,
  crearOtras: (total: number) => T,
): T[] {
  if (items.length <= maximo) return items;
  const visibles = items.slice(0, maximo - 1);
  const resto = items.slice(maximo - 1).reduce((s, i) => s + i.totalCents, 0);
  return [...visibles, crearOtras(resto)];
}
