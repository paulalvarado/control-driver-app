/**
 * Funcionalidades de Motion que se cargan de forma diferida con LazyMotion.
 * `domMax` incluye gestos de arrastre (hojas inferiores, deslizar) y animaciones de layout
 * (indicador de la barra inferior). Al estar en su propio chunk no pesa en la carga inicial.
 */
import { domMax } from 'motion/react';

export default domMax;
