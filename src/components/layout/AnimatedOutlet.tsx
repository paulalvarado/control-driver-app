/**
 * Outlet de React Router con transición animada entre páginas.
 *
 * Cada página se envuelve en un `m.div` con la ruta como `key`, de modo que AnimatePresence
 * pueda animar la salida de la anterior y la entrada de la nueva. La dirección (izquierda o
 * derecha) depende del orden de las secciones en la barra inferior.
 */
import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useOutlet } from 'react-router';
import { variantesPagina } from '../motion/variants';
import { posicionDeRuta } from './navigation';

/**
 * Congela el contenido del outlet al montarse. Sin esto, la página que está saliendo
 * mostraría el contenido de la nueva ruta durante su animación de salida.
 */
function OutletCongelado() {
  const outlet = useOutlet();
  const [congelado] = useState(outlet);
  return congelado;
}

/**
 * Renderiza la página actual con transición direccional y vuelve arriba al cambiar de ruta.
 */
export function AnimatedOutlet() {
  const { pathname } = useLocation();
  const posicion = posicionDeRuta(pathname);
  const posicionAnterior = useRef(posicion);
  const direccion = Math.sign(posicion - posicionAnterior.current);

  useEffect(() => {
    posicionAnterior.current = posicion;
    window.scrollTo({ top: 0 });
  }, [posicion]);

  return (
    <AnimatePresence mode="popLayout" initial={false} custom={direccion}>
      <m.div
        key={pathname}
        custom={direccion}
        variants={variantesPagina}
        initial="inicial"
        animate="visible"
        exit="salida"
        className="w-full"
      >
        <OutletCongelado />
      </m.div>
    </AnimatePresence>
  );
}
