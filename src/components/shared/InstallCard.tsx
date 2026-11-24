/**
 * Tarjeta "Instala la app": ofrece instalar la PWA en la pantalla de inicio.
 * Con Chrome/Edge abre el diálogo del navegador; en iPhone muestra los pasos de Safari. Se oculta
 * sola cuando la app ya se abrió instalada. Lógica en `lib/pwa-install.ts`.
 */
import { Download, EllipsisVertical, Share } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import { duracion } from '@/components/motion/variants';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { avisar } from '@/components/ui/Toaster';
import { instalarApp, useInstalacion } from '@/lib/pwa-install';

interface InstallCardProps {
  /**
   * Muestra también el caso sin oferta del navegador (instrucciones del menú ⋮). En "Más" se
   * omite para no insistir cuando la app ya está instalada pero se abrió en una pestaña.
   */
  incluirManual?: boolean;
}

/**
 * Tarjeta para instalar la app; no renderiza nada si no corresponde.
 */
export function InstallCard({ incluirManual = false }: InstallCardProps) {
  const modo = useInstalacion();
  const [instalando, setInstalando] = useState(false);
  const visible = modo === 'disponible' || modo === 'ios' || (incluirManual && modo === 'manual');

  /** Abre el diálogo del navegador y confirma el resultado. */
  const instalar = async () => {
    setInstalando(true);
    try {
      if (await instalarApp()) avisar({ mensaje: 'Listo: abre Driver desde tu pantalla de inicio' });
    } finally {
      setInstalando(false);
    }
  };

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <m.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: duracion.base }}
        >
          <Card className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-acento/15 text-acento">
                <Download className="size-5" aria-hidden="true" />
              </span>
              <div className="text-sm">
                <p className="font-medium">Instala la app</p>
                <p className="text-apagado">
                  Ábrela desde tu pantalla de inicio, a pantalla completa y sin la barra del navegador.
                </p>
              </div>
            </div>

            {modo === 'disponible' && (
              <Button
                ancho
                cargando={instalando}
                icono={<Download className="size-4" aria-hidden="true" />}
                onClick={instalar}
              >
                Instalar
              </Button>
            )}
            {modo === 'ios' && (
              <p className="flex items-center gap-2 rounded-xl bg-superficie-2 px-3 py-2 text-sm text-texto-suave">
                <Share className="size-4 shrink-0" aria-hidden="true" /> En Safari: Compartir → "Agregar a inicio".
              </p>
            )}
            {modo === 'manual' && (
              <p className="flex items-center gap-2 rounded-xl bg-superficie-2 px-3 py-2 text-sm text-texto-suave">
                <EllipsisVertical className="size-4 shrink-0" aria-hidden="true" /> Menú del navegador → "Instalar app".
                Si ya la instalaste, ábrela desde su ícono.
              </p>
            )}
          </Card>
        </m.div>
      )}
    </AnimatePresence>
  );
}
