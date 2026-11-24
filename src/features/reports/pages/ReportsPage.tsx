/**
 * Reportes (`/reportes`): ganancia neta por día contra la meta, rendimiento (por hora, por km,
 * km en vacío), mejor día de la semana, gasto por categoría (trabajo y personal), recargas vs
 * comisiones de inDriver, gasolina, mapa de calor de inicios de viaje y exportación CSV.
 */
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { m } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Mapa } from '@/components/map/Mapa';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Money } from '@/components/shared/Money';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { avisar } from '@/components/ui/Toaster';
import { hoyIso, mesLargo } from '@/lib/dates';
import { deE7 } from '@/lib/geo';
import { exportarCsv, useReporte } from '../api';
import { CategoryBars } from '../components/CategoryBars';
import { NetDailyChart } from '../components/NetDailyChart';

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** Primer y último día del mes desplazado `desplazamiento` meses desde el actual. */
function rangoMes(desplazamiento: number) {
  const hoy = new Date();
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento, 1);
  const fin = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento + 1, 0);
  // Fechas ISO: el orden de texto es cronológico; no se pide más allá de hoy.
  const hasta = [hoyIso(fin), hoyIso()].sort()[0] as string;
  return { desde: hoyIso(inicio), hasta, mes: hoyIso(inicio).slice(0, 7) };
}

/**
 * Página de reportes por mes.
 */
export function ReportsPage() {
  const [desplazamiento, setDesplazamiento] = useState(0);
  const [ambito, setAmbito] = useState<'work' | 'personal'>('work');
  const { desde, hasta, mes } = rangoMes(desplazamiento);
  const reporte = useReporte(desde, hasta);
  const r = reporte.data;
  const calor = useMemo(
    () =>
      (r?.tripOrigins ?? [])
        .filter((o) => o.latE7 !== null && o.lngE7 !== null)
        .map((o) => [deE7(o.lngE7 as number), deE7(o.latE7 as number)] as [number, number]),
    [r?.tripOrigins],
  );
  const mejorDia = r
    ? [...r.byWeekday].filter((d) => d.days > 0).sort((a, b) => b.averageNetCents - a.averageNetCents)[0]
    : null;
  const delAmbito = (r?.byCategory ?? []).filter((c) => c.scope === ambito);
  const totalAmbito = delAmbito.reduce((s, c) => s + c.totalCents, 0);
  const categorias = delAmbito.map((c) => ({
    ...c,
    percent: totalAmbito > 0 ? Math.round((c.totalCents / totalAmbito) * 100) : 0,
  }));

  return (
    <m.div variants={variantesEscalonadas} initial="inicial" animate="visible" className="flex flex-col gap-6">
      <m.div variants={variantesElemento}>
        <Link to="/mas" className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm">
          <ChevronLeft className="size-4" aria-hidden="true" /> Más
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="font-bold font-display text-[28px]">Reportes</h1>
          <div className="flex items-center gap-1" data-tour="reportes-mes">
            <button
              type="button"
              aria-label="Mes anterior"
              onClick={() => setDesplazamiento((d) => d - 1)}
              className="flex size-10 items-center justify-center rounded-full bg-superficie"
            >
              <ChevronLeft className="size-5" />
            </button>
            <span className="min-w-28 text-center font-medium text-sm">{mesLargo(mes)}</span>
            <button
              type="button"
              aria-label="Mes siguiente"
              disabled={desplazamiento >= 0}
              onClick={() => setDesplazamiento((d) => d + 1)}
              className="flex size-10 items-center justify-center rounded-full bg-superficie disabled:opacity-30"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
      </m.div>

      {reporte.isError && <ErrorState mensaje={reporte.error.message} onReintentar={() => reporte.refetch()} />}
      {!r ? (
        <ListSkeleton />
      ) : (
        <>
          <m.section
            variants={variantesElemento}
            className="rounded-3xl bg-acento p-5 text-acento-tinta"
            data-tour="reportes-total"
          >
            <p className="font-semibold text-xs">Ganancia neta del mes</p>
            <AnimatedMoney centavos={r.totals.netCents} className="cifras block font-bold text-[38px] leading-tight" />
            <p className="font-medium text-xs">
              Meta cumplida {r.daysMet} de {r.workDays} días de trabajo · personales{' '}
              <Money centavos={r.totals.personalExpenseCents} className="font-bold" />
            </p>
          </m.section>

          <m.section variants={variantesElemento} className="flex flex-col gap-3" data-tour="reportes-dia">
            <SectionTitle>Por día</SectionTitle>
            <Card>
              <NetDailyChart dias={r.daily} />
            </Card>
          </m.section>

          <m.section variants={variantesElemento} className="grid grid-cols-2 gap-3" data-tour="reportes-rendimiento">
            {(
              [
                ['Por hora', r.performance.profitPerHourCents, 'dinero'],
                ['Por km', r.performance.profitPerKmCents, 'dinero'],
                ['Horas', r.performance.hours, 'num'],
                ['Km recorridos', r.performance.distanceKm, 'num'],
                ['Viajes', r.performance.tripsCount, 'num'],
                [
                  'Km en vacío',
                  r.performance.emptyPercent === null ? null : `${r.performance.emptyPercent} %`,
                  'texto',
                ],
              ] as const
            ).map(([titulo, valor, tipo]) => (
              <div key={titulo} className="rounded-2xl bg-superficie p-3.5">
                <p className="text-apagado text-xs">{titulo}</p>
                {valor === null ? (
                  <p className="font-bold text-lg">—</p>
                ) : tipo === 'dinero' ? (
                  <Money centavos={valor as number} className="cifras block font-bold text-lg" />
                ) : (
                  <p className="cifras font-bold text-lg">{valor}</p>
                )}
              </div>
            ))}
          </m.section>

          {mejorDia && (
            <m.section variants={variantesElemento} className="flex flex-col gap-3" data-tour="reportes-semana">
              <SectionTitle>Promedio por día de la semana</SectionTitle>
              <Card
                className="flex items-end justify-between gap-1.5"
                aria-label={`Mejor día: ${DIAS[mejorDia.weekday - 1]}`}
              >
                {r.byWeekday.map((d) => {
                  const max = Math.max(1, ...r.byWeekday.map((x) => x.averageNetCents));
                  return (
                    <div key={d.weekday} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="flex h-24 w-full items-end">
                        <m.div
                          className={
                            d.weekday === mejorDia.weekday
                              ? 'w-full rounded-md bg-serie-ingreso'
                              : 'w-full rounded-md bg-serie-neutra'
                          }
                          style={{
                            height: `${Math.max(2, (Math.max(0, d.averageNetCents) / max) * 100)}%`,
                            originY: 1,
                          }}
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ duration: 0.4, delay: d.weekday * 0.04 }}
                        />
                      </div>
                      <span className="text-[11px] text-apagado">{DIAS[d.weekday - 1]}</span>
                    </div>
                  );
                })}
              </Card>
            </m.section>
          )}

          <m.section variants={variantesElemento} className="flex flex-col gap-3" data-tour="reportes-categorias">
            <SectionTitle>Gastos por categoría</SectionTitle>
            <SegmentedControl
              etiqueta="Ámbito de los gastos"
              opciones={[
                { valor: 'work', etiqueta: 'Del trabajo' },
                { valor: 'personal', etiqueta: 'Personales' },
              ]}
              valor={ambito}
              onChange={setAmbito}
            />
            <Card>
              {categorias.length === 0 ? (
                <p className="text-apagado text-sm">Sin gastos en este periodo.</p>
              ) : (
                <CategoryBars items={categorias} totalCents={categorias.reduce((s, c) => s + c.totalCents, 0)} />
              )}
            </Card>
          </m.section>

          <m.section variants={variantesElemento} className="grid grid-cols-2 gap-3" data-tour="reportes-billetera">
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Recargas inDriver</p>
              <Money centavos={r.wallet.rechargesCents} className="cifras block font-bold text-lg" />
              <p className="text-[11px] text-apagado">dinero que pasó a la billetera</p>
            </div>
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Comisiones</p>
              <Money centavos={r.wallet.commissionsCents} className="cifras block font-bold text-lg" />
              <p className="text-[11px] text-apagado">costo real del trabajo</p>
            </div>
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Gasolina</p>
              <Money centavos={r.fuel.spentCents} className="cifras block font-bold text-lg" />
              <p className="text-[11px] text-apagado">{r.fuel.gallons} galones</p>
            </div>
            <div className="rounded-2xl bg-superficie p-3.5">
              <p className="text-apagado text-xs">Tarifa promedio</p>
              <Money centavos={r.performance.averageFareCents} className="cifras block font-bold text-lg" />
              <p className="text-[11px] text-apagado">por viaje</p>
            </div>
          </m.section>

          {calor.length > 0 && (
            <m.section variants={variantesElemento} className="flex flex-col gap-3" data-tour="reportes-calor">
              <SectionTitle>Dónde empiezan tus viajes</SectionTitle>
              <Mapa calor={calor} className="h-64" etiqueta="Mapa de calor de inicios de viaje" />
            </m.section>
          )}

          <m.div variants={variantesElemento} data-tour="reportes-csv">
            <Button
              variante="secundario"
              ancho
              icono={<Download className="size-4" />}
              onClick={() =>
                exportarCsv(desde, hasta).catch(() => avisar({ tipo: 'error', mensaje: 'No se pudo exportar' }))
              }
            >
              Exportar movimientos (CSV)
            </Button>
          </m.div>
        </>
      )}
    </m.div>
  );
}
