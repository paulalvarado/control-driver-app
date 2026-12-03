/**
 * Ajustes (`/ajustes`): instalación, comisión de inDriver, notificaciones push (este
 * dispositivo, prueba y dispositivos registrados), avisos (tipos, hora del recordatorio de la
 * meta, umbrales, horario de silencio), respaldos y acceso a metas y categorías.
 */
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  Download,
  Smartphone,
  Tags,
  Target,
  Trash2,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { InstallCard } from '@/components/shared/InstallCard';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { avisar } from '@/components/ui/Toaster';
import { useSesion } from '@/features/auth/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { fechaCompacta, haceCuanto } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import { esNativo } from '@/lib/plataforma';
import { pushDisponible } from '@/lib/push';
import {
  type Ajustes,
  descargarArchivo,
  useActivarPush,
  useAjustes,
  useCrearRespaldo,
  useDispositivos,
  useEstadoPush,
  useGuardarAjustes,
  useProbarPush,
  useRespaldos,
  useRevocarDispositivo,
} from '../api';

/** Tipos de aviso configurables. */
const TIPOS_AVISO: { clave: string; titulo: string; descripcion: string }[] = [
  { clave: 'goal_reminder', titulo: 'Meta del día', descripcion: 'Cuánto te falta, a la hora elegida' },
  { clave: 'goal_met', titulo: 'Meta cumplida', descripcion: 'Cuando alcanzas la meta del día' },
  { clave: 'debt_due', titulo: 'Cuotas por vencer', descripcion: 'Antes del día de pago' },
  { clave: 'wallet_low', titulo: 'Saldo de inDriver bajo', descripcion: 'Para recargar a tiempo' },
  { clave: 'fuel_low', titulo: 'Tanque bajo', descripcion: 'Según el nivel estimado' },
  { clave: 'weekly_summary', titulo: 'Resumen semanal', descripcion: 'Los lunes' },
  { clave: 'monthly_summary', titulo: 'Resumen mensual', descripcion: 'El día 1' },
];

/**
 * Página de ajustes.
 */
export function SettingsPage() {
  const ajustes = useAjustes();
  const esAdmin = useSesion().data?.role === 'admin';
  const guardar = useGuardarAjustes();
  const a = ajustes.data;

  /** Guarda un cambio parcial y avisa si falla. */
  const cambiar = (cambios: Partial<Omit<Ajustes, 'baseCurrency'>>) =>
    guardar.mutate(cambios, { onError: () => avisar({ tipo: 'error', mensaje: 'No se pudo guardar el ajuste' }) });

  return (
    <>
      <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
        <ChevronLeft className="size-4" aria-hidden="true" /> Más
      </Link>
      <PageHeader titulo="Ajustes" />

      <div className="flex flex-col gap-8">
        {!esNativo() && <InstallCard incluirManual />}

        {a && <SeccionTrabajo ajustes={a} onCambiar={cambiar} />}

        <SeccionPush />

        {a && (
          <>
            <section className="flex flex-col gap-3" data-tour="ajustes-avisos">
              <SectionTitle>Avisos</SectionTitle>
              <Card className="flex flex-col divide-y divide-borde p-0">
                {TIPOS_AVISO.map((t) => (
                  <Fila key={t.clave} titulo={t.titulo} descripcion={t.descripcion}>
                    <Switch
                      etiqueta={t.titulo}
                      activo={a.notificationTypes[t.clave] !== false}
                      onCambiar={(v) => cambiar({ notificationTypes: { [t.clave]: v } })}
                    />
                  </Fila>
                ))}
              </Card>
            </section>
            <SeccionUmbrales ajustes={a} onCambiar={cambiar} />
          </>
        )}

        <section className="flex flex-col gap-3" data-tour="ajustes-datos">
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

        {/* Los respaldos son de la base completa (todos los conductores): solo el administrador. */}
        {esAdmin && <SeccionRespaldos />}
      </div>
    </>
  );
}

/** Fila de ajuste con título, descripción y control a la derecha. */
function Fila({ titulo, descripcion, children }: { titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div>
        <p className="font-medium text-sm">{titulo}</p>
        {descripcion && <p className="text-apagado text-xs">{descripcion}</p>}
      </div>
      {children}
    </div>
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

type AlCambiar = (cambios: Partial<Omit<Ajustes, 'baseCurrency'>>) => void;

/** Comisión de inDriver sugerida por viaje. */
function SeccionTrabajo({ ajustes, onCambiar }: { ajustes: Ajustes; onCambiar: AlCambiar }) {
  const [porcentaje, setPorcentaje] = useState(String(ajustes.defaultCommissionBp / 100));
  useEffect(() => setPorcentaje(String(ajustes.defaultCommissionBp / 100)), [ajustes.defaultCommissionBp]);
  return (
    <section className="flex flex-col gap-3" data-tour="ajustes-trabajo">
      <SectionTitle>Trabajo</SectionTitle>
      <Card className="flex flex-col gap-2">
        <Input
          etiqueta="Comisión de inDriver sugerida (%)"
          inputMode="decimal"
          value={porcentaje}
          onChange={(e) => setPorcentaje(e.target.value)}
          onBlur={() => {
            const valor = Number(porcentaje.replace(',', '.'));
            if (valor >= 0 && valor <= 50) onCambiar({ defaultCommissionBp: Math.round(valor * 100) });
          }}
        />
        <p className="text-apagado text-xs">
          Se propone al terminar cada viaje. Si no la registras viaje por viaje, ajusta el saldo de la billetera de
          inDriver y la diferencia se registra como comisión.
        </p>
      </Card>
    </section>
  );
}

/** Hora del recordatorio, umbrales y horario de silencio. */
function SeccionUmbrales({ ajustes, onCambiar }: { ajustes: Ajustes; onCambiar: AlCambiar }) {
  const [saldo, setSaldo] = useState(centavosATexto(ajustes.walletLowCents));
  return (
    <section className="flex flex-col gap-3" data-tour="ajustes-cuando">
      <SectionTitle>Cuándo avisar</SectionTitle>
      <Card className="grid grid-cols-2 gap-3">
        <Input
          etiqueta="Recordatorio de la meta"
          type="time"
          value={ajustes.goalReminderTime}
          onChange={(e) => e.target.value && onCambiar({ goalReminderTime: e.target.value })}
        />
        <Input
          etiqueta="Saldo inDriver mínimo"
          inputMode="decimal"
          value={saldo}
          onChange={(e) => setSaldo(e.target.value)}
          onBlur={() => {
            const c = textoACentavos(saldo || '0');
            if (c !== null) onCambiar({ walletLowCents: c });
          }}
        />
        <Input
          etiqueta="Tanque bajo (%)"
          inputMode="numeric"
          defaultValue={ajustes.fuelLowPercent}
          onBlur={(e) => {
            const v = Number(e.target.value);
            if (v >= 0 && v <= 100) onCambiar({ fuelLowPercent: Math.round(v) });
          }}
        />
        <div className="flex flex-col justify-end gap-1">
          <span className="font-medium text-sm text-texto-suave">Silencio de noche</span>
          <Switch
            etiqueta="Horario de silencio"
            activo={ajustes.quietHours.enabled}
            onCambiar={(v) => onCambiar({ quietHours: { ...ajustes.quietHours, enabled: v } })}
          />
        </div>
        {ajustes.quietHours.enabled && (
          <>
            <Input
              etiqueta="Silencio desde"
              type="time"
              value={ajustes.quietHours.start}
              onChange={(e) =>
                e.target.value && onCambiar({ quietHours: { ...ajustes.quietHours, start: e.target.value } })
              }
            />
            <Input
              etiqueta="Hasta"
              type="time"
              value={ajustes.quietHours.end}
              onChange={(e) =>
                e.target.value && onCambiar({ quietHours: { ...ajustes.quietHours, end: e.target.value } })
              }
            />
          </>
        )}
      </Card>
    </section>
  );
}

/** Activación de push en este dispositivo, prueba y lista de dispositivos. */
function SeccionPush() {
  const estado = useEstadoPush();
  const dispositivos = useDispositivos();
  const activar = useActivarPush();
  const probar = useProbarPush();
  const revocar = useRevocarDispositivo();
  const [disponible, setDisponible] = useState<boolean | null>(null);

  useEffect(() => {
    void pushDisponible().then(setDisponible);
  }, []);

  return (
    <section className="flex flex-col gap-3" data-tour="ajustes-push">
      <SectionTitle>Notificaciones</SectionTitle>
      <Card className="flex flex-col gap-3">
        {estado.data && !estado.data.configured && (
          <p className="rounded-xl bg-alerta/10 p-3 text-alerta text-xs">
            Falta configurar la cuenta de servicio de Firebase en la API: los avisos se guardan en la app pero no llegan
            al teléfono (ver docs/12-configuracion-externa.md).
          </p>
        )}
        {disponible === false ? (
          <p className="text-apagado text-sm">Este navegador no admite notificaciones push.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              icono={<BellRing className="size-4" />}
              cargando={activar.isPending}
              onClick={() =>
                activar.mutate(undefined, {
                  onSuccess: () => avisar({ mensaje: 'Notificaciones activadas en este dispositivo' }),
                  onError: (e) => avisar({ tipo: 'error', mensaje: e.message }),
                })
              }
            >
              Activar aquí
            </Button>
            <Button
              variante="secundario"
              cargando={probar.isPending}
              onClick={() => probar.mutate(undefined, { onSuccess: () => avisar({ mensaje: 'Prueba enviada' }) })}
            >
              Enviar prueba
            </Button>
          </div>
        )}
        {(dispositivos.data ?? []).map((d) => (
          <div key={d.id} className="flex items-center gap-3 border-borde border-t pt-3 text-sm">
            <Smartphone className="size-4 text-apagado" aria-hidden="true" />
            <span className="flex-1">
              <span className="block font-medium">{d.label}</span>
              <span className="block text-apagado text-xs">
                {d.active ? `Activo · ${haceCuanto(d.lastSeenAt)}` : 'Inactivo'}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Quitar ${d.label}`}
              onClick={() => revocar.mutate(d.id)}
              className="text-apagado hover:text-peligro-suave"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </Card>
    </section>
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
    <section className="flex flex-col gap-3" data-tour="ajustes-respaldos">
      <SectionTitle>Respaldos</SectionTitle>
      <Card className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-superficie-2 text-texto-suave">
            <DatabaseBackup className="size-5" aria-hidden="true" />
          </span>
          <p className="text-apagado text-sm">
            Copia automática de la base cada noche (se guardan 30 días). Los puntos GPS de más de 90 días se borran; los
            recorridos de jornadas y viajes se conservan.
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
