/**
 * Metas (`/metas`): anillos de avance, meta del mes en ganancia neta, días de trabajo y cómo se
 * calcula cada meta. Todo se mide en ganancia neta: ingresos del trabajo − gastos del trabajo.
 */
import { CalendarDays, Info } from 'lucide-react';
import { m } from 'motion/react';
import { type FormEvent, useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Money } from '@/components/shared/Money';
import { ErrorState } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { MoneyField } from '@/components/ui/MoneyField';
import { Skeleton } from '@/components/ui/Skeleton';
import { avisar } from '@/components/ui/Toaster';
import { useAjustes, useGuardarAjustes } from '@/features/settings/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { cn } from '@/lib/cn';
import { hoyIso, mesLargo } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import { useGuardarMetaMensual, useMetaMensual, useMetaSugerida, useMetas } from '../api';
import { GoalRings } from '../components/GoalRings';

/** Días de la semana ISO con su inicial. */
const DIAS = [
  { valor: 1, corto: 'L', nombre: 'Lunes' },
  { valor: 2, corto: 'M', nombre: 'Martes' },
  { valor: 3, corto: 'M', nombre: 'Miércoles' },
  { valor: 4, corto: 'J', nombre: 'Jueves' },
  { valor: 5, corto: 'V', nombre: 'Viernes' },
  { valor: 6, corto: 'S', nombre: 'Sábado' },
  { valor: 7, corto: 'D', nombre: 'Domingo' },
];

/**
 * Página de metas.
 */
export function GoalsPage() {
  const metas = useMetas();
  const mes = hoyIso().slice(0, 7);

  return (
    <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-7">
      <m.div variants={variantesElemento}>
        <PageHeader titulo="Metas" subtitulo="En ganancia neta" />
      </m.div>

      {metas.isError && <ErrorState mensaje={metas.error.message} onReintentar={() => metas.refetch()} />}

      <m.div variants={variantesElemento} data-tour="metas-anillos">
        {metas.data ? <GoalRings metas={metas.data} /> : <Skeleton className="mx-auto size-[232px] rounded-full" />}
      </m.div>

      {metas.data?.hasGoal && metas.data.isWorkDay && (
        <m.p variants={variantesElemento} data-tour="metas-base" className="-mt-3 text-center text-apagado text-sm">
          Meta base del día <Money centavos={metas.data.day.baseCents} className="font-medium text-texto-suave" /> ·
          quedan {metas.data.month.remainingWorkDays} días de trabajo en el mes
        </m.p>
      )}

      <m.div variants={variantesElemento}>
        <FormularioMeta mes={mes} />
      </m.div>

      <m.div variants={variantesElemento}>
        <DiasDeTrabajo />
      </m.div>

      <m.div variants={variantesElemento}>
        <Card className="flex gap-3" data-tour="metas-explicacion">
          <Info className="mt-0.5 size-5 shrink-0 text-apagado" aria-hidden="true" />
          <div className="flex flex-col gap-2 text-apagado text-sm">
            <p>
              <span className="font-medium text-texto-suave">Ganancia neta</span> = ingresos del trabajo (viajes,
              propinas, bonos) − gastos del trabajo (gasolina, comisión de inDriver, mantenimiento…). Los gastos
              personales y las recargas de saldo no la cambian.
            </p>
            <p>
              <span className="font-medium text-texto-suave">Meta de hoy</span> = lo que falta del mes ÷ días de trabajo
              que quedan. Si vas adelantado baja; si vas atrasado sube. No cambia durante el día.
            </p>
            <p>
              <span className="font-medium text-texto-suave">Meta de la semana</span> = meta base × días de trabajo de
              la semana (lunes a domingo).
            </p>
          </div>
        </Card>
      </m.div>
    </m.div>
  );
}

/** Formulario de la meta mensual. */
function FormularioMeta({ mes }: { mes: string }) {
  const meta = useMetaMensual(mes);
  const sugerida = useMetaSugerida();
  const guardar = useGuardarMetaMensual();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (meta.data) setTexto(meta.data.amountCents > 0 ? centavosATexto(meta.data.amountCents) : '');
  }, [meta.data]);

  /** Valida y guarda la meta del mes actual. */
  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    const centavos = textoACentavos(texto || '0');
    if (centavos === null) {
      setError('Monto inválido');
      return;
    }
    setError(undefined);
    guardar.mutate(
      { month: mes, amountCents: centavos },
      {
        onSuccess: () => avisar({ mensaje: 'Meta guardada' }),
        onError: () => avisar({ tipo: 'error', mensaje: 'No se pudo guardar la meta' }),
      },
    );
  };

  return (
    <section className="flex flex-col gap-3" data-tour="metas-formulario">
      <SectionTitle>Meta de {mesLargo(mes)}</SectionTitle>
      <form onSubmit={alEnviar} className="flex flex-col gap-3">
        <MoneyField
          etiqueta="Ganancia neta que quieres lograr en el mes"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          error={error}
        />
        {meta.data?.inherited && (
          <p className="-mt-1 text-apagado text-xs">Viene del mes anterior. Guárdala para fijarla en este mes.</p>
        )}
        {!!sugerida.data?.suggestedCents && (
          <button
            type="button"
            onClick={() => setTexto(centavosATexto(sugerida.data.suggestedCents))}
            className="flex flex-col items-start gap-0.5 rounded-2xl border border-borde-fuerte bg-superficie px-4 py-3 text-left"
          >
            <span className="font-semibold text-sm">
              Sugerida: <Money centavos={sugerida.data.suggestedCents} className="text-acento" />
            </span>
            <span className="text-apagado text-xs">
              Cuotas de deudas <Money centavos={sugerida.data.debtsCents} /> + gastos personales promedio{' '}
              <Money centavos={sugerida.data.personalAverageCents} />. Toca para usarla.
            </span>
          </button>
        )}
        <Button type="submit" tamano="lg" ancho cargando={guardar.isPending}>
          Guardar meta
        </Button>
      </form>
    </section>
  );
}

/** Selección de los días de trabajo de la semana. */
function DiasDeTrabajo() {
  const ajustes = useAjustes();
  const guardar = useGuardarAjustes();
  const dias = ajustes.data?.workDays ?? [];

  /** Activa o desactiva un día (siempre queda al menos uno). */
  const alternar = (valor: number) => {
    const nuevos = dias.includes(valor) ? dias.filter((d) => d !== valor) : [...dias, valor];
    if (nuevos.length === 0) return;
    guardar.mutate({ workDays: nuevos }, { onError: () => avisar({ tipo: 'error', mensaje: 'No se pudo guardar' }) });
  };

  return (
    <section className="flex flex-col gap-3" data-tour="metas-dias">
      <SectionTitle>Días de trabajo</SectionTitle>
      <p className="-mt-1 flex items-center gap-1.5 text-apagado text-sm">
        <CalendarDays className="size-4" aria-hidden="true" /> La meta del mes se reparte entre estos días.
      </p>
      <div className="flex justify-between gap-1.5">
        {DIAS.map((d) => {
          const activo = dias.includes(d.valor);
          return (
            <m.button
              key={d.valor}
              type="button"
              aria-pressed={activo}
              aria-label={d.nombre}
              whileTap={{ scale: 0.9 }}
              disabled={!ajustes.data}
              onClick={() => alternar(d.valor)}
              className={cn(
                'flex size-12 items-center justify-center rounded-2xl border font-bold font-display transition-colors',
                activo ? 'border-acento bg-acento text-acento-tinta' : 'border-borde-fuerte text-apagado',
              )}
            >
              {d.corto}
            </m.button>
          );
        })}
      </div>
    </section>
  );
}
