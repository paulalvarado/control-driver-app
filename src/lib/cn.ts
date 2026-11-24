/**
 * Utilidad para combinar clases de Tailwind.
 */
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Une clases condicionales (clsx) y resuelve conflictos de Tailwind (twMerge), de modo que
 * la última clase gana: `cn('p-2', condicion && 'p-4')` → `'p-4'`.
 *
 * @param clases Cadenas, objetos o arreglos de clases.
 * @returns Cadena de clases final.
 */
export function cn(...clases: ClassValue[]): string {
  return twMerge(clsx(clases));
}
