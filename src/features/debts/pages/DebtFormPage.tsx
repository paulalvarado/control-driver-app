/**
 * Formulario de deuda (`/deudas/nueva` y `/deudas/:id/editar`).
 *
 * Soporta dos casos al crear:
 * - Nueva: el saldo pendiente es el monto original.
 * - Ya la venía pagando: se indica el saldo pendiente de hoy y las cuotas ya pagadas; la app
 *   empieza a seguirla desde hoy sin necesidad de cargar el historial.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import { PageHeader } from '@/components/layout/PageHeader';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { avisar } from '@/components/ui/Toaster';
import { useCuentas } from '@/features/accounts/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { ApiError } from '@/lib/api-client';
import { hoyIso } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import {
  type DatosDeuda,
  type Deuda,
  type DireccionDeuda,
  FRECUENCIAS,
  type FrecuenciaDeuda,
  TIPOS_DEUDA,
  type TipoDeuda,
  useDeuda,
  useGuardarDeuda,
} from '../api';

const monto = z.string().refine((v) => textoACentavos(v) !== null && (textoACentavos(v) ?? 0) > 0, 'Monto inválido');
const montoOpcional = z.string().refine((v) => v.trim() === '' || textoACentavos(v) !== null, 'Monto inválido');
const enteroOpcional = (min: number, max: number) =>
  z
    .string()
    .refine(
      (v) => v.trim() === '' || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max),
      `Entre ${min} y ${max}`,
    );

const esquema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(60),
  counterparty: z.string().trim().max(60),
  type: z.string(),
  original: monto,
  originalStartDate: z.string().min(1, 'Indica la fecha'),
  saldoHoy: montoOpcional,
  cuotasPagadas: enteroOpcional(0, 1200),
  cuota: montoOpcional,
  frequency: z.string(),
  dueDay: enteroOpcional(1, 31),
  totalInstallments: enteroOpcional(1, 1200),
  tasa: z.string().refine((v) => v.trim() === '' || /^\d+(\.\d{1,2})?$/.test(v.trim()), 'Usa un número, ej. 12.5'),
  defaultAccountId: z.string(),
  notes: z.string().max(500),
});
type Formulario = z.infer<typeof esquema>;

/** Valores del formulario a partir de una deuda existente (o vacíos). */
function valoresIniciales(d?: Deuda): Formulario {
  return {
    name: d?.name ?? '',
    counterparty: d?.counterparty ?? '',
    type: d?.type ?? 'loan',
    original: d ? centavosATexto(d.originalAmountCents) : '',
    originalStartDate: d?.originalStartDate ?? hoyIso(),
    saldoHoy: d ? centavosATexto(d.balanceAtTrackingStartCents) : '',
    cuotasPagadas: d ? String(d.installmentsPaidBefore) : '',
    cuota: d?.installmentCents ? centavosATexto(d.installmentCents) : '',
    frequency: d?.frequency ?? 'monthly',
    dueDay: d?.dueDay ? String(d.dueDay) : '',
    totalInstallments: d?.totalInstallments ? String(d.totalInstallments) : '',
    tasa: d?.annualInterestRateBp ? String(d.annualInterestRateBp / 100) : '',
    defaultAccountId: d?.defaultAccountId ? String(d.defaultAccountId) : '',
    notes: d?.notes ?? '',
  };
}

/** Convierte "12.5" (%) a puntos básicos (1250). */
const porcentajeABp = (texto: string) => (texto.trim() ? Math.round(Number(texto) * 100) : null);
const entero = (texto: string) => (texto.trim() ? Number(texto) : null);

/**
 * Página del formulario (crear o editar según haya `:id`).
 */
export function DebtFormPage() {
  const params = useParams();
  const id = params.id ? Number(params.id) : null;
  const deuda = useDeuda(id ?? 0);

  if (id && deuda.isPending) return <ListSkeleton filas={5} />;
  if (id && deuda.isError) return <ErrorState mensaje={deuda.error.message} onReintentar={() => deuda.refetch()} />;
  return <FormularioDeuda deuda={id ? deuda.data : undefined} />;
}

/**
 * Formulario en sí (separado para inicializarlo cuando la deuda ya cargó).
 */
function FormularioDeuda({ deuda }: { deuda?: Deuda }) {
  const navigate = useNavigate();
  const guardar = useGuardarDeuda();
  const cuentas = useCuentas();
  const [modo, setModo] = useState<'nueva' | 'existente'>(
    deuda && deuda.installmentsPaidBefore > 0 ? 'existente' : 'nueva',
  );
  const [direccion, setDireccion] = useState<DireccionDeuda>(deuda?.direction ?? 'i_owe');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<Formulario>({ resolver: zodResolver(esquema), defaultValues: valoresIniciales(deuda) });

  useEffect(() => reset(valoresIniciales(deuda)), [deuda, reset]);
  const frecuencia = watch('frequency') as FrecuenciaDeuda;

  /** Arma los datos de la API según el modo y guarda. */
  const alEnviar = handleSubmit((f) => {
    const original = textoACentavos(f.original) ?? 0;
    const existente = modo === 'existente';
    if (existente && !f.saldoHoy.trim()) {
      setError('saldoHoy', { message: 'Indica cuánto debes hoy' });
      return;
    }

    const datos: DatosDeuda = {
      name: f.name,
      counterparty: f.counterparty || null,
      direction: direccion,
      type: f.type as TipoDeuda,
      originalAmountCents: original,
      originalStartDate: f.originalStartDate,
      installmentCents: f.cuota ? textoACentavos(f.cuota) : null,
      frequency: f.frequency as FrecuenciaDeuda,
      dueDay: f.frequency === 'monthly' ? entero(f.dueDay) : null,
      totalInstallments: entero(f.totalInstallments),
      annualInterestRateBp: porcentajeABp(f.tasa),
      defaultAccountId: f.defaultAccountId ? Number(f.defaultAccountId) : null,
      notes: f.notes || null,
    };
    if (!deuda) {
      datos.trackingStartDate = existente ? hoyIso() : f.originalStartDate;
      datos.balanceAtTrackingStartCents = existente ? (textoACentavos(f.saldoHoy) ?? original) : original;
      datos.installmentsPaidBefore = existente ? (entero(f.cuotasPagadas) ?? 0) : 0;
    } else {
      datos.balanceAtTrackingStartCents = textoACentavos(f.saldoHoy) ?? deuda.balanceAtTrackingStartCents;
      datos.installmentsPaidBefore = entero(f.cuotasPagadas) ?? 0;
    }

    guardar.mutate(
      { id: deuda?.id, ...datos },
      {
        onSuccess: (guardada) => {
          avisar({ mensaje: deuda ? 'Deuda actualizada' : 'Deuda registrada' });
          navigate(`/deudas/${guardada.id}`, { replace: true });
        },
        onError: (e) => setError('root', { message: e instanceof ApiError ? e.message : 'No se pudo guardar' }),
      },
    );
  });

  return (
    <>
      <Link
        to={deuda ? `/deudas/${deuda.id}` : '/deudas'}
        className="-ml-1 mb-3 inline-flex items-center gap-1 text-apagado text-sm"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> {deuda ? deuda.name : 'Deudas'}
      </Link>
      <PageHeader titulo={deuda ? 'Editar deuda' : 'Nueva deuda'} />

      <form onSubmit={alEnviar} noValidate className="flex flex-col gap-4">
        {!deuda && (
          <SegmentedControl
            etiqueta="¿Es una deuda nueva?"
            opciones={[
              { valor: 'nueva', etiqueta: 'Es nueva' },
              { valor: 'existente', etiqueta: 'Ya la venía pagando' },
            ]}
            valor={modo}
            onChange={setModo}
          />
        )}
        <SegmentedControl
          etiqueta="Dirección"
          opciones={[
            { valor: 'i_owe', etiqueta: 'Yo debo' },
            { valor: 'owed_to_me', etiqueta: 'Me deben' },
          ]}
          valor={direccion}
          onChange={setDireccion}
        />

        <Input etiqueta="Nombre" placeholder="Ej. Préstamo auto" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-3">
          <Input
            etiqueta={direccion === 'i_owe' ? 'Acreedor' : 'Deudor'}
            placeholder="Banco o persona"
            {...register('counterparty')}
          />
          <Select
            etiqueta="Tipo"
            opciones={Object.entries(TIPOS_DEUDA).map(([valor, etiqueta]) => ({ valor, etiqueta }))}
            {...register('type')}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <MoneyField etiqueta="Monto original" error={errors.original?.message} {...register('original')} />
          <Input
            etiqueta="Fecha de inicio"
            type="date"
            error={errors.originalStartDate?.message}
            {...register('originalStartDate')}
          />
        </div>

        {(modo === 'existente' || deuda) && (
          <div className="flex flex-col gap-3 rounded-2xl border border-borde bg-superficie p-4">
            <p className="font-medium text-sm">{deuda ? 'Situación al empezar a seguirla' : 'Situación de hoy'}</p>
            <div className="grid grid-cols-2 gap-3">
              <MoneyField
                etiqueta={deuda ? 'Saldo de entonces' : 'Saldo de hoy'}
                error={errors.saldoHoy?.message}
                {...register('saldoHoy')}
              />
              <Input
                etiqueta="Cuotas pagadas"
                inputMode="numeric"
                placeholder="0"
                error={errors.cuotasPagadas?.message}
                {...register('cuotasPagadas')}
              />
            </div>
            <p className="text-apagado text-xs">Tómalo de tu último estado de cuenta. No hace falta el historial.</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <MoneyField etiqueta="Cuota" placeholder="Opcional" error={errors.cuota?.message} {...register('cuota')} />
          <Select
            etiqueta="Frecuencia"
            opciones={Object.entries(FRECUENCIAS).map(([valor, etiqueta]) => ({ valor, etiqueta }))}
            {...register('frequency')}
          />
          {/* Misma rejilla de 2 columnas: los campos se acomodan solos según la frecuencia. */}
          {frecuencia === 'monthly' && (
            <Input
              etiqueta="Día de pago"
              inputMode="numeric"
              placeholder="1–31"
              error={errors.dueDay?.message}
              {...register('dueDay')}
            />
          )}
          <Input
            etiqueta="Total cuotas"
            inputMode="numeric"
            placeholder="Opcional"
            error={errors.totalInstallments?.message}
            {...register('totalInstallments')}
          />
          <Input
            etiqueta="Tasa anual %"
            inputMode="decimal"
            placeholder="Ej. 12.5"
            error={errors.tasa?.message}
            {...register('tasa')}
          />
        </div>

        <Select
          etiqueta="Cuenta de pago habitual"
          vacio="Ninguna"
          opciones={(cuentas.data ?? []).map((c) => ({ valor: c.id, etiqueta: c.name }))}
          {...register('defaultAccountId')}
        />
        <Input etiqueta="Notas" placeholder="Opcional" maxLength={500} {...register('notes')} />

        {errors.root && (
          <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" tamano="lg" ancho cargando={guardar.isPending}>
          {deuda ? 'Guardar cambios' : 'Registrar deuda'}
        </Button>
      </form>
    </>
  );
}
