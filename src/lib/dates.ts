/**
 * Utilidades de fechas para mostrar en la interfaz. Las fechas contables viajan como
 * `YYYY-MM-DD`; los cortes de mes oficiales los calcula la API con APP_TIMEZONE.
 */
import { LOCALE } from './money';

/**
 * Fecha de hoy en formato contable `YYYY-MM-DD` según la hora local del dispositivo.
 */
export function hoyIso(ahora = new Date()): string {
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Pone en mayúscula solo la primera letra: "vie 20 de nov" → "Vie 20 de nov". */
function primeraMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Fecha corta para encabezados: "Vie 20 de nov".
 */
export function fechaCorta(fecha = new Date()): string {
  const texto = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })
    .format(fecha)
    .replace(/\./g, '')
    .replace(',', '');
  return primeraMayuscula(texto);
}

/**
 * Nombre del mes con mayúscula inicial: "Noviembre".
 */
export function nombreMes(fecha = new Date()): string {
  return primeraMayuscula(new Intl.DateTimeFormat(LOCALE, { month: 'long' }).format(fecha));
}

/** Convierte `YYYY-MM-DD` a Date local (sin desfase por zona horaria). */
export function deFechaIso(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/**
 * Etiqueta de un día para agrupar listas: "Hoy", "Ayer" o "Jue 18 de nov".
 */
export function etiquetaDia(fecha: string, ahora = new Date()): string {
  if (fecha === hoyIso(ahora)) return 'Hoy';
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  if (fecha === hoyIso(ayer)) return 'Ayer';
  return fechaCorta(deFechaIso(fecha));
}

/**
 * Fecha legible completa: "20 de noviembre de 2026".
 */
export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(deFechaIso(fecha));
}

/**
 * Fecha compacta: "22 nov" (o "22 nov 2027" si no es del año actual).
 */
export function fechaCompacta(fecha: string, ahora = new Date()): string {
  const d = deFechaIso(fecha);
  const opciones: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== ahora.getFullYear()) opciones.year = 'numeric';
  return new Intl.DateTimeFormat(LOCALE, opciones).format(d).replace(/\./g, '').replace(' de ', ' ');
}

/**
 * Tiempo transcurrido desde un instante ISO: "hace un momento", "hace 5 min", "hace 3 h",
 * "ayer", "Jue 18 de nov".
 */
export function haceCuanto(instante: string, ahora = new Date()): string {
  const fecha = new Date(instante);
  const minutos = Math.round((ahora.getTime() - fecha.getTime()) / 60_000);
  if (minutos < 1) return 'hace un momento';
  if (minutos < 60) return `hace ${minutos} min`;
  if (minutos < 24 * 60 && fecha.getDate() === ahora.getDate()) return `hace ${Math.round(minutos / 60)} h`;
  return etiquetaDia(hoyIso(fecha), ahora).replace('Hoy', 'hoy').replace('Ayer', 'ayer');
}

/**
 * "en 3 días", "mañana", "hoy", "hace 2 días".
 */
export function relativoEnDias(dias: number): string {
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'mañana';
  if (dias === -1) return 'ayer';
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
}

/**
 * Saludo según la hora del día: "Buenos días" (5–11), "Buenas tardes" (12–18), "Buenas noches".
 */
export function saludo(ahora = new Date()): string {
  const hora = ahora.getHours();
  if (hora >= 5 && hora < 12) return 'Buenos días';
  if (hora >= 12 && hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/**
 * Mes abreviado de un `YYYY-MM` para ejes: "2026-11" → "Nov".
 */
export function mesCorto(mes: string): string {
  const [y, m] = mes.split('-').map(Number) as [number, number];
  const texto = new Intl.DateTimeFormat(LOCALE, { month: 'short' }).format(new Date(y, m - 1, 1)).replace('.', '');
  return primeraMayuscula(texto);
}

/**
 * Mes y año legibles de un `YYYY-MM`: "2026-11" → "Noviembre 2026".
 */
export function mesLargo(mes: string): string {
  const [y, m] = mes.split('-').map(Number) as [number, number];
  return primeraMayuscula(
    new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)),
  ).replace(' de ', ' ');
}
