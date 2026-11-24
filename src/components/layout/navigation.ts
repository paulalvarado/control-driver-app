/**
 * Definición de las secciones de la barra inferior. El orden determina la dirección de la
 * transición entre pestañas (hacia la derecha o hacia la izquierda).
 */
import { CarTaxiFront, Ellipsis, House, type LucideIcon, Target } from 'lucide-react';

export interface SeccionNavegacion {
  ruta: string;
  etiqueta: string;
  icono: LucideIcon;
  /** Rutas que pertenecen a esta pestaña aunque no empiecen con su ruta (secciones de "Más"). */
  relacionadas?: string[];
}

/** Secciones principales. El botón "+" (alta rápida) va en el centro y no es una ruta. */
export const SECCIONES: readonly SeccionNavegacion[] = [
  { ruta: '/', etiqueta: 'Inicio', icono: House },
  { ruta: '/jornada', etiqueta: 'Jornada', icono: CarTaxiFront, relacionadas: ['/viajes', '/mapa'] },
  { ruta: '/metas', etiqueta: 'Metas', icono: Target },
  {
    ruta: '/mas',
    etiqueta: 'Más',
    icono: Ellipsis,
    relacionadas: [
      '/movimientos',
      '/cuentas',
      '/ajustes',
      '/gasolina',
      '/deudas',
      '/reportes',
      '/notificaciones',
      '/tutoriales',
    ],
  },
];

/** true si `pathname` es `ruta` o una subruta suya. */
function coincide(pathname: string, ruta: string) {
  return ruta === '/' ? pathname === '/' : pathname === ruta || pathname.startsWith(`${ruta}/`);
}

/**
 * Índice de la pestaña a la que pertenece una ruta (o -1).
 */
export function indiceDeSeccion(pathname: string): number {
  return SECCIONES.findIndex(
    (s) => coincide(pathname, s.ruta) || (s.relacionadas ?? []).some((r) => coincide(pathname, r)),
  );
}

/**
 * Posición de una ruta para calcular la dirección de la animación.
 * Las subrutas (p. ej. /cuentas/4 o /ajustes dentro de "Más") cuentan como un nivel más profundo.
 *
 * @returns Un número comparable: índice de la sección + 0.5 si es una subruta.
 */
export function posicionDeRuta(pathname: string): number {
  const indice = indiceDeSeccion(pathname);
  if (indice === -1) return 0;
  const seccion = SECCIONES[indice];
  const esSubruta = seccion !== undefined && pathname !== seccion.ruta;
  return indice + (esSubruta ? 0.5 : 0);
}
