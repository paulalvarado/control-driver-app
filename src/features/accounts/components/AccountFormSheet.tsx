/**
 * Formulario (en hoja inferior) para crear o editar una cuenta.
 * En tarjetas de crédito se pide el "saldo usado" en positivo y se guarda como saldo negativo.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { COLORES } from '@/lib/icons';
import { textoACentavos } from '@/lib/money';
import { type Cuenta, TIPOS_CUENTA, type TipoCuenta, useGuardarCuenta } from '../api';

/** Valida que un texto opcional sea un monto (vacío = 0). */
const montoOpcional = z.string().refine((v) => v.trim() === '' || textoACentavos(v) !== null, 'Monto inválido');

const esquema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(60),
  type: z.enum(['cash', 'bank', 'credit_card', 'wallet', 'platform_wallet', 'savings']),
  saldo: montoOpcional,
  limite: montoOpcional,
  color: z.string(),
  includeInTotal: z.boolean(),
});
type Formulario = z.infer<typeof esquema>;

interface AccountFormSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Cuenta a editar; si se omite, crea una nueva. */
  cuenta?: Cuenta | null;
}

/** Valores iniciales del formulario a partir de una cuenta (o vacíos). */
function valoresIniciales(cuenta?: Cuenta | null): Formulario {
  if (!cuenta)
    return { name: '', type: 'bank', saldo: '', limite: '', color: COLORES[3] ?? '#38BDF8', includeInTotal: true };
  return {
    name: cuenta.name,
    type: cuenta.type,
    // En tarjetas el saldo inicial es negativo (lo usado); en el formulario se muestra en positivo.
    saldo: centavosATexto(Math.abs(cuenta.initialBalanceCents)),
    limite: cuenta.creditLimitCents ? centavosATexto(cuenta.creditLimitCents) : '',
    color: cuenta.color ?? COLORES[3] ?? '#38BDF8',
    includeInTotal: cuenta.includeInTotal,
  };
}

/**
 * Hoja con el formulario de cuenta.
 */
export function AccountFormSheet({ abierto, onCerrar, cuenta }: AccountFormSheetProps) {
  const guardar = useGuardarCuenta();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<Formulario>({ resolver: zodResolver(esquema), defaultValues: valoresIniciales(cuenta) });

  useEffect(() => {
    if (abierto) reset(valoresIniciales(cuenta));
  }, [abierto, cuenta, reset]);

  const tipo = watch('type') as TipoCuenta;
  const esTarjeta = tipo === 'credit_card';

  /** Convierte el formulario a los datos de la API y guarda. */
  const alEnviar = handleSubmit((f) => {
    const saldo = textoACentavos(f.saldo || '0') ?? 0;
    guardar.mutate(
      {
        id: cuenta?.id,
        name: f.name,
        type: f.type,
        initialBalanceCents: esTarjeta ? -saldo : saldo,
        creditLimitCents: esTarjeta && f.limite ? textoACentavos(f.limite) : null,
        color: f.color,
        includeInTotal: f.includeInTotal,
      },
      {
        onSuccess: () => {
          avisar({ mensaje: cuenta ? 'Cuenta actualizada' : 'Cuenta creada' });
          onCerrar();
        },
        onError: (e) => setError('root', { message: e instanceof ApiError ? e.message : 'No se pudo guardar' }),
      },
    );
  });

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo={cuenta ? 'Editar cuenta' : 'Nueva cuenta'}>
      <form onSubmit={alEnviar} noValidate className="flex flex-col gap-4 pb-2">
        <Input
          etiqueta="Nombre"
          placeholder="Ej. Banco Agrícola, Efectivo"
          error={errors.name?.message}
          {...register('name')}
        />
        <Select
          etiqueta="Tipo"
          opciones={Object.entries(TIPOS_CUENTA).map(([valor, t]) => ({ valor, etiqueta: t.etiqueta }))}
          {...register('type')}
        />
        <div className={cn('grid gap-3', esTarjeta && 'grid-cols-2')}>
          <MoneyField
            etiqueta={esTarjeta ? 'Saldo usado al empezar' : 'Saldo al empezar'}
            error={errors.saldo?.message}
            {...register('saldo')}
          />
          {esTarjeta && (
            <MoneyField etiqueta="Límite de crédito" error={errors.limite?.message} {...register('limite')} />
          )}
        </div>
        {cuenta && (
          <p className="-mt-2 text-apagado text-xs">
            Para corregir el saldo actual usa "Ajustar saldo"; cambiar el saldo inicial modifica el historial.
          </p>
        )}

        <Controller
          control={control}
          name="color"
          render={({ field }) => (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-medium text-sm text-texto-suave">Color</legend>
              <div className="flex flex-wrap gap-2">
                {COLORES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Color ${color}`}
                    aria-pressed={field.value === color}
                    onClick={() => field.onChange(color)}
                    className={cn(
                      'size-9 rounded-full border-2 transition-transform',
                      field.value === color ? 'scale-110 border-texto' : 'border-transparent',
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </fieldset>
          )}
        />

        <label className="flex items-center justify-between gap-3 rounded-xl bg-superficie-2 px-4 py-3">
          <span>
            <span className="block font-medium text-sm">Incluir en el patrimonio</span>
            <span className="block text-apagado text-xs">Suma al total disponible del inicio</span>
          </span>
          <input type="checkbox" className="size-5 accent-[var(--color-acento)]" {...register('includeInTotal')} />
        </label>

        {errors.root && (
          <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" tamano="lg" ancho cargando={guardar.isPending}>
          {cuenta ? 'Guardar cambios' : 'Crear cuenta'}
        </Button>
      </form>
    </Sheet>
  );
}
