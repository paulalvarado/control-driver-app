/**
 * Centro de tutoriales (`/tutoriales`): todos los tutoriales guiados, cuáles ya viste y un
 * botón para verlos de nuevo. «Volver a mostrarlos» hace que se abran solos otra vez.
 */

import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ChevronLeft, GraduationCap, Play, RotateCcw } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { avisar } from '@/components/ui/Toaster';
import { useTrabajoStore } from '@/features/work/store';
import { claves } from '@/lib/query-keys';
import { iniciarTour, reiniciarTutoriales, tourVisto } from '../guide';
import { TOURS } from '../tours';

/**
 * Página del centro de tutoriales.
 */
export function GuidePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const trabajando = useTrabajoStore((s) => Boolean(s.jornada));
  const [confirmar, setConfirmar] = useState(false);
  const [, refrescar] = useState(0);
  const lista = TOURS.filter((t) => t.enCentro);
  const vistos = lista.filter((t) => tourVisto(t.id)).length;

  /** Va a la pantalla del tutorial y lo abre. */
  const ver = (id: string, ruta: string) => {
    navigate(ruta);
    window.setTimeout(() => void iniciarTour(id), 700);
  };

  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader titulo="Tutoriales" subtitulo={`${vistos} de ${lista.length} vistos`} />

      <div className="mb-5 flex gap-3 rounded-[20px] border border-borde bg-superficie p-4">
        <GraduationCap className="size-6 shrink-0 text-acento" aria-hidden="true" />
        <p className="text-sm text-texto-suave">
          Cada pantalla tiene un recorrido guiado que se abre solo la primera vez. Aquí puedes verlos cuando quieras;
          también con el botón <strong className="text-texto">?</strong> de cada pantalla.
          {trabajando && ' Con el modo trabajo encendido no se abren solos.'}
        </p>
      </div>

      <m.ul variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-2.5">
        {lista.map((t) => {
          const visto = tourVisto(t.id);
          return (
            <m.li key={t.id} variants={variantesElemento}>
              <button
                type="button"
                onClick={() => ver(t.id, t.ruta)}
                className="flex w-full items-center gap-3 rounded-[18px] border border-borde bg-superficie px-4 py-3.5 text-left transition-colors hover:bg-superficie-2"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-superficie-2 text-acento">
                  <t.icono className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-semibold text-[15px]">
                    {t.titulo}
                    {visto && <CheckCircle2 className="size-4 text-acento" aria-label="Visto" />}
                  </span>
                  <span className="block text-apagado text-xs">{t.descripcion}</span>
                </span>
                <Play className="size-4 shrink-0 text-apagado" aria-hidden="true" />
              </button>
            </m.li>
          );
        })}
      </m.ul>

      <Button
        variante="secundario"
        ancho
        className="mt-6"
        icono={<RotateCcw className="size-4" aria-hidden="true" />}
        onClick={() => setConfirmar(true)}
      >
        Volver a mostrarlos todos
      </Button>

      <ConfirmSheet
        abierto={confirmar}
        onCerrar={() => setConfirmar(false)}
        titulo="¿Volver a mostrar los tutoriales?"
        descripcion="Se abrirán solos otra vez la próxima vez que entres a cada pantalla, en todos tus dispositivos."
        etiquetaConfirmar="Sí, mostrarlos"
        onConfirmar={async () => {
          setConfirmar(false);
          await reiniciarTutoriales();
          await queryClient.invalidateQueries({ queryKey: claves.ajustes });
          refrescar((n) => n + 1);
          avisar({ mensaje: 'Los tutoriales se volverán a abrir solos' });
        }}
      />
    </>
  );
}
