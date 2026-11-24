/**
 * Ajustes (`/ajustes`): instalación de la app, respaldos de la base y acceso a categorías.
 * Las metas y los días de trabajo se configuran en `/metas`.
 */
import { ChevronLeft, ChevronRight, DatabaseBackup, Download, Tags, Target } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { InstallCard } from '@/components/shared/InstallCard';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { avisar } from '@/components/ui/Toaster';
import { fechaCompacta } from '@/lib/dates';
import { descargarArchivo, useCrearRespaldo, useRespaldos } from '../api';

/**
 * Página de ajustes.
 */
export function SettingsPage() {
  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader titulo="Ajustes" />

      <div className="flex flex-col gap-8">
        <InstallCard incluirManual />

        <section className="flex flex-col gap-3">
          <SectionTitle>Datos</SectionTitle>
          <Card className="flex flex-col divide-y divide-borde p-0">
            <EnlaceAjuste
              a="/metas"
              icono={<Target className="size-5" />}
              titulo="Metas y días de trabajo"
              descripcion="Meta del mes en ganancia neta"
            />
            <EnlaceAjuste
              a="/ajustes/categorias"
              icono={<Tags className="size-5" />}
              titulo="Categorías"
              descripcion="Cuáles son del trabajo y cuáles personales"
            />
          </Card>
        </section>

        <SeccionRespaldos />
      </div>
    </>
  );
}

/** Enlace a una sub-página de ajustes. */
function EnlaceAjuste({
  a,
  icono,
  titulo,
  descripcion,
}: {
  a: string;
  icono: ReactNode;
  titulo: string;
  descripcion?: string;
}) {
  return (
    <Link to={a} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-superficie-2">
      <span className="text-apagado">{icono}</span>
      <span className="flex-1">
        <span className="block font-medium text-sm">{titulo}</span>
        {descripcion && <span className="block text-apagado text-xs">{descripcion}</span>}
      </span>
      <ChevronRight className="size-4 text-apagado/60" aria-hidden="true" />
    </Link>
  );
}

/**
 * Respaldos de la base de datos: se crean solos cada noche; aquí se puede crear uno al momento y
 * descargarlos para guardar una copia fuera del servidor.
 */
function SeccionRespaldos() {
  const respaldos = useRespaldos();
  const crear = useCrearRespaldo();

  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>Respaldos</SectionTitle>
      <Card className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-superficie-2 text-texto-suave">
            <DatabaseBackup className="size-5" aria-hidden="true" />
          </span>
          <p className="text-apagado text-sm">
            Copia automática de la base cada noche (se guardan 30 días). Descarga una de vez en cuando para tener una
            copia fuera del servidor.
          </p>
        </div>
        <Button
          variante="secundario"
          cargando={crear.isPending}
          onClick={() =>
            crear.mutate(undefined, {
              onSuccess: () => avisar({ mensaje: 'Respaldo creado' }),
              onError: () => avisar({ tipo: 'error', mensaje: 'No se pudo crear el respaldo' }),
            })
          }
        >
          Respaldar ahora
        </Button>
        {(respaldos.data ?? []).slice(0, 5).map((r) => (
          <div key={r.name} className="flex items-center gap-3 border-borde border-t pt-3 text-sm">
            <span className="flex-1">
              <span className="block font-medium">{fechaCompacta(r.date)}</span>
              <span className="block text-apagado text-xs">{(r.sizeBytes / 1024).toFixed(0)} KB</span>
            </span>
            <button
              type="button"
              aria-label={`Descargar respaldo del ${fechaCompacta(r.date)}`}
              onClick={() =>
                descargarArchivo(`/backups/${r.name}`, r.name).catch(() =>
                  avisar({ tipo: 'error', mensaje: 'No se pudo descargar' }),
                )
              }
              className="flex size-9 items-center justify-center rounded-lg text-texto-suave hover:text-acento"
            >
              <Download className="size-4" />
            </button>
          </div>
        ))}
      </Card>
    </section>
  );
}
