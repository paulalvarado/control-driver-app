/**
 * Gasolina (`/gasolina`): vehículo, nivel estimado del tanque, rendimiento real (km/galón),
 * costo por km, repostajes y ajuste manual del nivel.
 */
import { ChevronLeft, Fuel, Gauge, Plus, Settings2, Trash2 } from 'lucide-react';
import { m } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { fechaCompacta, hoyIso } from '@/lib/dates';
import {
  type EstadoCombustible,
  galonesAMl,
  kmGalonAMPorL,
  mlAGalones,
  mPorLAKmGalon,
  type Repostaje,
  useAjustarNivel,
  useCombustible,
  useEliminarRepostaje,
  useGuardarVehiculo,
} from '../api';
import { RefuelSheet } from '../components/RefuelSheet';
import { TankGauge } from '../components/TankGauge';

/**
 * Página de gasolina.
 */
export function FuelPage() {
  const combustible = useCombustible();
  const [repostando, setRepostando] = useState(false);
  const [editandoVehiculo, setEditandoVehiculo] = useState(false);
  const [ajustando, setAjustando] = useState(false);
  const [borrando, setBorrando] = useState<Repostaje | null>(null);
  const eliminar = useEliminarRepostaje();
  const c = combustible.data;

  return (
    <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-6">
      <m.div variants={variantesElemento}>
        <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
          <ChevronLeft className="size-4" aria-hidden="true" /> Más
        </Link>
        <PageHeader
          titulo="Gasolina"
          subtitulo={c?.vehicle?.name}
          acciones={
            c?.vehicle ? (
              <Button
                variante="secundario"
                data-tour="gasolina-vehiculo"
                icono={<Settings2 className="size-4" />}
                onClick={() => setEditandoVehiculo(true)}
              >
                Vehículo
              </Button>
            ) : undefined
          }
        />
      </m.div>

      {combustible.isError && (
        <ErrorState mensaje={combustible.error.message} onReintentar={() => combustible.refetch()} />
      )}
      {!c ? (
        <ListSkeleton />
      ) : !c.vehicle ? (
        <m.div variants={variantesElemento} data-tour="gasolina-vehiculo">
          <EmptyState
            icono={Fuel}
            titulo="Registra tu vehículo"
            descripcion="Con la capacidad del tanque y el rendimiento estimado calculamos el costo por km y el nivel del tanque."
            accion={<Button onClick={() => setEditandoVehiculo(true)}>Registrar vehículo</Button>}
          />
        </m.div>
      ) : (
        <>
          <m.section
            variants={variantesElemento}
            data-tour="gasolina-tanque"
            className="flex items-center gap-5 rounded-3xl bg-superficie p-5"
          >
            <TankGauge porcentaje={c.tank?.percent ?? null} />
            <div className="flex flex-1 flex-col gap-1">
              <p className="text-apagado text-xs">Tanque (estimado)</p>
              <p className="cifras font-bold text-[34px] leading-none">
                {c.tank?.percent === null || c.tank?.percent === undefined ? '—' : `${c.tank.percent} %`}
              </p>
              <p className="text-apagado text-sm">
                {c.tank?.levelMl !== null && c.tank?.levelMl !== undefined
                  ? `${mlAGalones(c.tank.levelMl).toFixed(1)} gal · ≈ ${c.tank.rangeKm} km`
                  : 'Registra un tanque lleno para estimarlo'}
              </p>
              <button
                type="button"
                data-tour="gasolina-ajustar"
                onClick={() => setAjustando(true)}
                className="self-start font-medium text-acento text-sm"
              >
                Ajustar nivel
              </button>
            </div>
          </m.section>

          <m.div variants={variantesElemento} className="grid grid-cols-3 gap-3" data-tour="gasolina-indicadores">
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Rendimiento</p>
              <p className="cifras font-bold text-lg">{c.efficiency.kmPerGallon}</p>
              <p className="text-apagado text-[11px]">km/gal {c.efficiency.measured ? 'medido' : 'estimado'}</p>
            </div>
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Costo por km</p>
              {c.refuels.length > 0 ? (
                <Money centavos={c.costPerKmCents} className="cifras block font-bold text-lg" />
              ) : (
                <p className="font-bold text-lg">—</p>
              )}
            </div>
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Precio prom.</p>
              {c.refuels.length > 0 ? (
                <Money centavos={c.pricePerGallonCents} className="cifras block font-bold text-lg" />
              ) : (
                <p className="font-bold text-lg">—</p>
              )}
              <p className="text-apagado text-[11px]">por galón</p>
            </div>
          </m.div>

          <m.div variants={variantesElemento}>
            <Button
              tamano="lg"
              ancho
              icono={<Plus className="size-5" />}
              data-tour="gasolina-repostar"
              onClick={() => setRepostando(true)}
            >
              Registrar repostaje
            </Button>
          </m.div>

          {c.efficiency.cycles.length > 0 && (
            <m.section variants={variantesElemento} className="flex flex-col gap-2">
              <SectionTitle>Rendimiento medido</SectionTitle>
              {c.efficiency.cycles
                .slice()
                .reverse()
                .map((ciclo) => (
                  <div key={ciclo.hasta} className="flex justify-between rounded-2xl bg-superficie px-4 py-3 text-sm">
                    <span className="text-texto-suave">
                      {fechaCompacta(hoyIso(new Date(ciclo.desde)))} → {fechaCompacta(hoyIso(new Date(ciclo.hasta)))}
                    </span>
                    <span className="cifras font-semibold">
                      {(ciclo.distanciaM / 1000).toFixed(0)} km · {ciclo.kmPerGallon} km/gal
                    </span>
                  </div>
                ))}
            </m.section>
          )}

          <m.section variants={variantesElemento} className="flex flex-col gap-2" data-tour="gasolina-lista">
            <SectionTitle>Repostajes</SectionTitle>
            {c.refuels.length === 0 ? (
              <p className="text-apagado text-sm">Aún no hay repostajes.</p>
            ) : (
              c.refuels.map((r) => (
                <div key={r.id} className="flex items-center gap-3 rounded-2xl bg-superficie px-4 py-3">
                  <Fuel className="size-5 text-gasto" aria-hidden="true" />
                  <div className="flex-1 text-sm">
                    <p className="font-medium">
                      {mlAGalones(r.volumeMl).toFixed(2)} gal{' '}
                      {r.fullTank && <span className="text-acento">· lleno</span>}
                    </p>
                    <p className="text-apagado text-xs">
                      {fechaCompacta(hoyIso(new Date(r.filledAt)))} · <Money centavos={r.pricePerGallonCents} />
                      /gal
                    </p>
                  </div>
                  <Money centavos={r.amountCents} tono="gasto" className="font-semibold" />
                  <button
                    type="button"
                    aria-label="Eliminar repostaje"
                    onClick={() => setBorrando(r)}
                    className="text-apagado hover:text-peligro-suave"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))
            )}
          </m.section>
        </>
      )}

      <RefuelSheet abierto={repostando} onCerrar={() => setRepostando(false)} />
      <VehicleSheet abierto={editandoVehiculo} onCerrar={() => setEditandoVehiculo(false)} estado={c} />
      <NivelSheet abierto={ajustando} onCerrar={() => setAjustando(false)} capacidadMl={c?.tank?.capacityMl ?? 0} />
      <ConfirmSheet
        abierto={borrando !== null}
        onCerrar={() => setBorrando(null)}
        titulo="¿Eliminar el repostaje?"
        descripcion="También se anula su gasto en Gasolina."
        etiquetaConfirmar="Eliminar"
        peligro
        cargando={eliminar.isPending}
        onConfirmar={() => borrando && eliminar.mutate(borrando.id, { onSuccess: () => setBorrando(null) })}
      />
    </m.div>
  );
}

/** Hoja de datos del vehículo (en galones y km/galón). */
function VehicleSheet({
  abierto,
  onCerrar,
  estado,
}: {
  abierto: boolean;
  onCerrar: () => void;
  estado: EstadoCombustible | undefined;
}) {
  const guardar = useGuardarVehiculo();
  const [nombre, setNombre] = useState('');
  const [tanque, setTanque] = useState('');
  const [rendimiento, setRendimiento] = useState('');
  const [tipo, setTipo] = useState<'regular' | 'special' | 'diesel'>('regular');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    const v = estado?.vehicle;
    setNombre(v?.name ?? '');
    setTanque(v ? mlAGalones(v.tankCapacityMl).toFixed(1) : '');
    setRendimiento(v ? mPorLAKmGalon(v.estimatedMPerL).toFixed(0) : '');
    setTipo(v?.fuelType ?? 'regular');
    setError(null);
  }, [abierto, estado?.vehicle]);

  /** Valida y guarda. */
  const alGuardar = () => {
    const galones = Number(tanque.replace(',', '.'));
    const kmGal = Number(rendimiento.replace(',', '.'));
    if (!nombre.trim()) return setError('Ponle un nombre');
    if (!(galones >= 3 && galones <= 50)) return setError('Capacidad del tanque entre 3 y 50 galones');
    if (!(kmGal >= 8 && kmGal <= 150)) return setError('Rendimiento entre 8 y 150 km/galón');
    guardar.mutate(
      {
        name: nombre.trim(),
        fuelType: tipo,
        tankCapacityMl: galonesAMl(galones),
        estimatedMPerL: kmGalonAMPorL(kmGal),
      },
      {
        onSuccess: () => {
          avisar({ mensaje: 'Vehículo guardado' });
          onCerrar();
        },
        onError: () => setError('No se pudo guardar'),
      },
    );
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo="Vehículo">
      <div className="flex flex-col gap-4 pb-2">
        <Input
          etiqueta="Nombre"
          value={nombre}
          placeholder="Corolla 2015"
          onChange={(e) => setNombre(e.target.value)}
        />
        <SegmentedControl
          etiqueta="Combustible"
          opciones={[
            { valor: 'regular', etiqueta: 'Regular' },
            { valor: 'special', etiqueta: 'Especial' },
            { valor: 'diesel', etiqueta: 'Diésel' },
          ]}
          valor={tipo}
          onChange={setTipo}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            etiqueta="Tanque (galones)"
            inputMode="decimal"
            value={tanque}
            onChange={(e) => setTanque(e.target.value)}
          />
          <Input
            etiqueta="Rendimiento (km/gal)"
            inputMode="decimal"
            value={rendimiento}
            onChange={(e) => setRendimiento(e.target.value)}
          />
        </div>
        <p className="flex gap-2 text-apagado text-xs">
          <Gauge className="size-4 shrink-0" aria-hidden="true" /> El rendimiento se reemplaza por el real cuando
          registras dos tanques llenos con jornadas de por medio.
        </p>
        {error && (
          <p role="alert" className="text-peligro-suave text-sm">
            {error}
          </p>
        )}
        <Button tamano="lg" ancho cargando={guardar.isPending} onClick={alGuardar}>
          Guardar
        </Button>
      </div>
    </Sheet>
  );
}

/** Hoja para ajustar el nivel del tanque por fracciones. */
function NivelSheet({
  abierto,
  onCerrar,
  capacidadMl,
}: {
  abierto: boolean;
  onCerrar: () => void;
  capacidadMl: number;
}) {
  const ajustar = useAjustarNivel();
  const opciones = [
    ['Reserva', 0.1],
    ['¼', 0.25],
    ['½', 0.5],
    ['¾', 0.75],
    ['Lleno', 1],
  ] as const;
  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo="¿Cuánto marca el tanque?">
      <Card className="grid grid-cols-5 gap-2 p-2">
        {opciones.map(([etiqueta, fraccion]) => (
          <button
            key={etiqueta}
            type="button"
            disabled={ajustar.isPending}
            onClick={() =>
              ajustar.mutate(Math.round(capacidadMl * fraccion), {
                onSuccess: () => {
                  avisar({ mensaje: 'Nivel ajustado' });
                  onCerrar();
                },
              })
            }
            className="h-14 rounded-xl bg-superficie-2 font-bold font-display transition-colors hover:bg-acento/15"
          >
            {etiqueta}
          </button>
        ))}
      </Card>
    </Sheet>
  );
}
