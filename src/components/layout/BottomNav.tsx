/**
 * Barra de navegación inferior flotante (estilo B · Noche) con el botón "+" central.
 * El fondo de la pestaña activa se desliza entre opciones con una animación de layout.
 */

import { Plus } from 'lucide-react';
import { m } from 'motion/react';
import { Link, useLocation } from 'react-router';
import { cn } from '@/lib/cn';
import { useUiStore } from '@/stores/ui.store';
import { resorte } from '../motion/variants';
import { indiceDeSeccion, SECCIONES, type SeccionNavegacion } from './navigation';

/**
 * Barra fija abajo, centrada y con ancho máximo para que en escritorio no se estire.
 */
export function BottomNav() {
  const abrirAcciones = useUiStore((s) => s.setAccionesAbiertas);
  const [inicio, jornada, metas, mas] = SECCIONES;

  return (
    <nav
      aria-label="Navegación principal"
      className="pb-seguro pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
    >
      <div className="pointer-events-auto flex h-[68px] w-full max-w-md items-center justify-around rounded-[26px] border border-borde-fuerte bg-superficie/95 px-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-md">
        {inicio && <Pestana seccion={inicio} />}
        {jornada && <Pestana seccion={jornada} />}

        <m.button
          type="button"
          aria-label="Registrar"
          data-tour="nav-registrar"
          onClick={() => abrirAcciones(true)}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          transition={resorte.presion}
          className="flex size-[54px] items-center justify-center rounded-full bg-acento text-acento-tinta shadow-[0_0_0_6px_rgba(163,230,53,0.12)]"
        >
          <Plus className="size-[26px]" strokeWidth={2.5} aria-hidden="true" />
        </m.button>

        {metas && <Pestana seccion={metas} />}
        {mas && <Pestana seccion={mas} />}
      </div>
    </nav>
  );
}

/**
 * Una pestaña de la barra. Solo muestra el ícono; la etiqueta queda para lectores de pantalla
 * y como tooltip.
 */
function Pestana({ seccion }: { seccion: SeccionNavegacion }) {
  const Icono = seccion.icono;
  const { pathname } = useLocation();
  // Activa si la ruta actual pertenece a esta sección (incluye las secciones de "Más").
  const activa = SECCIONES[indiceDeSeccion(pathname)] === seccion;

  return (
    <Link
      to={seccion.ruta}
      data-tour={`nav-${seccion.ruta === '/' ? 'inicio' : seccion.ruta.slice(1)}`}
      aria-label={seccion.etiqueta}
      aria-current={activa ? 'page' : undefined}
      title={seccion.etiqueta}
      className="relative flex size-12 items-center justify-center rounded-2xl"
    >
      {activa && (
        <m.span
          layoutId="indicador-navegacion"
          transition={resorte.indicador}
          className="absolute inset-0 rounded-2xl bg-acento/15"
        />
      )}
      <m.span whileTap={{ scale: 0.88 }} transition={resorte.presion} className="relative">
        <Icono
          className={cn('size-[22px] transition-colors', activa ? 'text-acento' : 'text-apagado')}
          aria-hidden="true"
        />
      </m.span>
    </Link>
  );
}
