/**
 * Modo trabajo (`/jornada`): enciende o apaga la jornada (el GPS solo corre con el modo trabajo
 * encendido), inicia y termina viajes con un toque, y muestra cronómetro, kilómetros, viajes y
 * ganancia de la jornada. Botones grandes: se usa dentro del vehículo.
 */
import {
  BatteryWarning,
  CarTaxiFront,
  ChevronRight,
  Map as MapIcon,
  PenLine,
  Power,
  RadioTower,
  Satellite,
  X,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { resorte, variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';
import { fechaCompacta, hoyIso } from '@/lib/dates';
import { cronometro, formatearDistancia, formatearDuracion } from '@/lib/geo';
import { esNativo } from '@/lib/plataforma';
import { PLATAFORMAS, useEstadoTrabajo, useJornadas } from '../api';
import { EndTripSheet } from '../components/EndTripSheet';
import { ManualTripSheet } from '../components/ManualTripSheet';
import { apagarModoTrabajo, cancelarViaje, encenderModoTrabajo, iniciarViaje } from '../controller';
import { abrirAjustesDeUbicacion } from '../lib/tracker';
import { type Plataforma, useTrabajoStore } from '../store';

/** Fuerza un re-render cada segundo (cronómetros). */
function useReloj(activo: boolean) {
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    if (!activo) return;
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activo]);
  return ahora;
}

/** Clave para mostrar una sola vez el consejo de batería. */
const CLAVE_CONSEJO_BATERIA = 'cd-consejo-bateria';

/**
 * Página del modo trabajo.
 */
export function WorkPage() {
  const jornada = useTrabajoStore((s) => s.jornada);
  const [manual, setManual] = useState(false);

  return (
    <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-6">
      <m.div variants={variantesElemento}>
        <PageHeader
          titulo="Jornada"
          subtitulo={jornada ? 'Modo trabajo encendido' : 'Modo trabajo apagado'}
          acciones={
            <Link
              to="/mapa"
              aria-label="Mapa en vivo"
              data-tour="jornada-mapa"
              className="flex size-11 items-center justify-center rounded-full border border-borde-fuerte bg-superficie"
            >
              <MapIcon className="size-5" aria-hidden="true" />
            </Link>
          }
        />
      </m.div>

      <AnimatePresence mode="wait" initial={false}>
        {jornada ? (
          <m.div
            key="activa"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <JornadaActiva />
          </m.div>
        ) : (
          <m.div
            key="apagada"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <BotonEncender />
          </m.div>
        )}
      </AnimatePresence>

      <m.div variants={variantesElemento}>
        <Button
          variante="secundario"
          ancho
          icono={<PenLine className="size-4" aria-hidden="true" />}
          data-tour="jornada-manual"
          onClick={() => setManual(true)}
        >
          Registrar un viaje a mano
        </Button>
      </m.div>

      <m.div variants={variantesElemento}>
        <HistorialJornadas />
      </m.div>

      <ManualTripSheet abierto={manual} onCerrar={() => setManual(false)} />
    </m.div>
  );
}

/** Botón grande para encender el modo trabajo, con anillos que pulsan. */
function BotonEncender() {
  const [encendiendo, setEncendiendo] = useState(false);
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <div className="relative flex size-56 items-center justify-center">
        {[0, 1].map((i) => (
          <m.span
            key={i}
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-acento/40"
            initial={{ scale: 0.7, opacity: 0.8 }}
            animate={{ scale: 1.15, opacity: 0 }}
            transition={{ duration: 2.2, repeat: Number.POSITIVE_INFINITY, delay: i * 1.1, ease: 'easeOut' }}
          />
        ))}
        <m.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={resorte.presion}
          disabled={encendiendo}
          onClick={async () => {
            setEncendiendo(true);
            try {
              await encenderModoTrabajo();
            } finally {
              setEncendiendo(false);
            }
          }}
          data-tour="jornada-encender"
          className="relative flex size-44 flex-col items-center justify-center gap-2 rounded-full bg-acento text-acento-tinta shadow-[0_0_0_10px_rgba(163,230,53,0.12)]"
        >
          <Power className="size-12" strokeWidth={2.5} aria-hidden="true" />
          <span className="font-bold font-display text-lg leading-tight">
            Encender
            <br />
            modo trabajo
          </span>
        </m.button>
      </div>
      <p className="max-w-xs text-center text-apagado text-sm">
        El GPS solo registra tus kilómetros mientras el modo trabajo está encendido.
      </p>
    </div>
  );
}

/** Estado del GPS como etiqueta. */
function ChipGps() {
  const estado = useTrabajoStore((s) => s.estadoGps);
  const pendientes = useTrabajoStore((s) => s.pendientes);
  const textos = {
    apagado: 'GPS apagado',
    buscando: 'Buscando señal GPS…',
    ok: 'GPS activo',
    'sin-permiso': 'Sin permiso de ubicación',
    error: 'Error del GPS',
  } as const;
  const malo = estado === 'sin-permiso' || estado === 'error';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => malo && abrirAjustesDeUbicacion()}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-xs',
          malo
            ? 'bg-peligro/15 text-peligro-suave'
            : estado === 'ok'
              ? 'bg-acento/15 text-acento'
              : 'bg-alerta/15 text-alerta',
        )}
      >
        <Satellite className="size-3.5" aria-hidden="true" /> {textos[estado]}
        {malo && esNativo() && ' · Abrir ajustes'}
      </button>
      {pendientes > 0 && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-superficie-2 px-3 py-1.5 font-medium text-texto-suave text-xs">
          <RadioTower className="size-3.5" aria-hidden="true" /> {pendientes} por enviar
        </span>
      )}
    </div>
  );
}

/** Panel de la jornada activa: cronómetro, km, viaje en curso y apagar. */
function JornadaActiva() {
  const navigate = useNavigate();
  const jornada = useTrabajoStore((s) => s.jornada);
  const viaje = useTrabajoStore((s) => s.viaje);
  const kmLocal = useTrabajoStore((s) => s.distanciaJornadaM);
  const kmViaje = useTrabajoStore((s) => s.distanciaViajeM);
  const servidor = useEstadoTrabajo(true);
  const ahora = useReloj(true);
  const [plataforma, setPlataforma] = useState<Plataforma>('indriver');
  const [terminando, setTerminando] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [mostrarConsejo, setMostrarConsejo] = useState(
    () => esNativo() && localStorage.getItem(CLAVE_CONSEJO_BATERIA) !== 'visto',
  );

  if (!jornada) return null;
  const resumen = servidor.data?.shift?.clientId === jornada.clientId ? servidor.data.shift : null;
  const distancia = Math.max(kmLocal, resumen?.distanceM ?? 0);
  const viajesHoy = resumen?.trips?.filter((t) => t.status === 'completed') ?? [];

  return (
    <div className="flex flex-col gap-5">
      {mostrarConsejo && (
        <div className="flex gap-3 rounded-[18px] border border-alerta/30 bg-alerta/10 p-4">
          <BatteryWarning className="size-5 shrink-0 text-alerta" aria-hidden="true" />
          <div className="flex-1 text-sm">
            <p className="font-semibold">Para que el GPS no se detenga</p>
            <p className="text-texto-suave">
              En Ajustes de Android → Apps → Control Driver → Batería, elige «Sin restricciones».
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar consejo"
            onClick={() => {
              localStorage.setItem(CLAVE_CONSEJO_BATERIA, 'visto');
              setMostrarConsejo(false);
            }}
            className="self-start text-apagado"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Tarjeta de la jornada */}
      <section
        className="flex flex-col gap-4 rounded-3xl border border-borde bg-superficie p-5"
        aria-label="Jornada en curso"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <span className="pulso-vivo size-2.5 rounded-full bg-peligro" aria-hidden="true" /> Jornada en curso
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Dato titulo="Tiempo">{cronometro(jornada.startedAt, ahora)}</Dato>
          <Dato titulo="Recorrido">{formatearDistancia(distancia)}</Dato>
          <Dato titulo="Viajes">{viajesHoy.length}</Dato>
        </div>
        {resumen && (
          <div className="flex items-baseline justify-between border-borde border-t pt-3 text-sm">
            <span className="text-apagado">Tarifas de la jornada</span>
            <AnimatedMoney centavos={resumen.faresCents} className="cifras font-bold text-lg" />
          </div>
        )}
        <ChipGps />
      </section>

      {/* Viaje: iniciar o en curso */}
      <AnimatePresence mode="wait" initial={false}>
        {viaje ? (
          <m.section
            key="viaje"
            layoutId="tarjeta-viaje"
            transition={resorte.hoja}
            className="flex flex-col gap-4 rounded-3xl bg-acento p-5 text-acento-tinta"
            aria-label="Viaje en curso"
          >
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-bold font-display">
                <CarTaxiFront className="size-5" aria-hidden="true" /> Viaje {PLATAFORMAS[viaje.platform]}
              </p>
              <span className="cifras font-bold text-lg">{cronometro(viaje.startedAt, ahora)}</span>
            </div>
            <p className="cifras font-bold text-[40px] leading-none">{formatearDistancia(kmViaje)}</p>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <m.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setTerminando(true)}
                className="h-16 rounded-2xl bg-acento-tinta font-bold text-acento text-lg"
              >
                Terminar viaje
              </m.button>
              <button
                type="button"
                onClick={() => void cancelarViaje()}
                className="h-16 rounded-2xl border border-acento-tinta/30 px-4 font-semibold text-sm"
              >
                Cancelar
              </button>
            </div>
          </m.section>
        ) : (
          <m.section
            key="sin-viaje"
            layoutId="tarjeta-viaje"
            transition={resorte.hoja}
            className="flex flex-col gap-3"
            aria-label="Iniciar viaje"
          >
            <SegmentedControl
              etiqueta="Plataforma del viaje"
              opciones={[
                { valor: 'indriver', etiqueta: 'inDriver' },
                { valor: 'private', etiqueta: 'Particular' },
              ]}
              valor={plataforma === 'other' ? 'private' : plataforma}
              onChange={setPlataforma}
            />
            <m.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={resorte.presion}
              onClick={() => void iniciarViaje(plataforma)}
              className="flex h-20 items-center justify-center gap-3 rounded-3xl bg-acento font-bold text-acento-tinta text-xl"
            >
              <CarTaxiFront className="size-7" aria-hidden="true" /> Iniciar viaje
            </m.button>
          </m.section>
        )}
      </AnimatePresence>

      {viajesHoy.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Viajes de esta jornada</SectionTitle>
          {viajesHoy
            .slice()
            .reverse()
            .map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-2xl bg-superficie px-4 py-3 text-sm">
                <span>
                  <span className="font-medium">{PLATAFORMAS[t.platform]}</span>
                  <span className="text-apagado"> · {formatearDistancia(t.distanceM)}</span>
                </span>
                <Money centavos={t.fareCents} tono="ingreso" className="font-semibold" />
              </div>
            ))}
        </section>
      )}

      <Button
        variante="peligro"
        tamano="lg"
        ancho
        icono={<Power className="size-5" aria-hidden="true" />}
        onClick={() => setConfirmarApagar(true)}
      >
        Apagar modo trabajo
      </Button>

      <EndTripSheet
        abierto={terminando}
        onCerrar={() => setTerminando(false)}
        plataforma={viaje?.platform ?? 'indriver'}
        comisionBp={servidor.data?.suggestedCommissionBp ?? 1000}
      />
      <ConfirmSheet
        abierto={confirmarApagar}
        onCerrar={() => setConfirmarApagar(false)}
        titulo="¿Apagar el modo trabajo?"
        descripcion={
          viaje
            ? 'Hay un viaje en curso: se cancelará sin cobro. Termínalo primero si ya cobraste.'
            : 'El GPS deja de registrar y verás el resumen de la jornada.'
        }
        etiquetaConfirmar="Apagar"
        peligro
        onConfirmar={async () => {
          setConfirmarApagar(false);
          const id = await apagarModoTrabajo();
          if (id) navigate(`/jornada/${id}`);
        }}
      />
    </div>
  );
}

/** Dato pequeño de la tarjeta de jornada. */
function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-apagado text-xs">{titulo}</p>
      <p className="cifras font-bold text-xl">{children}</p>
    </div>
  );
}

/** Jornadas anteriores. */
function HistorialJornadas() {
  const jornadas = useJornadas();
  const lista = (jornadas.data ?? []).filter((j) => !j.active);
  return (
    <section className="flex flex-col gap-2" data-tour="jornada-historial">
      <SectionTitle
        accion={
          <Link to="/viajes" className="font-medium text-acento text-sm">
            Viajes
          </Link>
        }
      >
        Jornadas anteriores
      </SectionTitle>
      {jornadas.isPending ? (
        <ListSkeleton filas={2} />
      ) : lista.length === 0 ? (
        <EmptyState
          icono={CarTaxiFront}
          titulo="Sin jornadas todavía"
          descripcion="Enciende el modo trabajo al salir a manejar."
        />
      ) : (
        lista.map((j) => (
          <Link
            key={j.clientId}
            to={`/jornada/${j.clientId}`}
            className="flex items-center gap-3 rounded-2xl bg-superficie px-4 py-3 transition-colors hover:bg-superficie-2"
          >
            <div className="flex-1">
              <p className="font-medium text-sm">{fechaCompacta(hoyIso(new Date(j.startedAt)))}</p>
              <p className="text-apagado text-xs">
                {formatearDuracion(j.durationMin)} · {formatearDistancia(j.distanceM)} · {j.tripsCount}{' '}
                {j.tripsCount === 1 ? 'viaje' : 'viajes'}
              </p>
            </div>
            <Money centavos={j.estimatedProfitCents} className="cifras font-semibold text-sm" />
            <ChevronRight className="size-4 text-apagado/60" aria-hidden="true" />
          </Link>
        ))
      )}
    </section>
  );
}
