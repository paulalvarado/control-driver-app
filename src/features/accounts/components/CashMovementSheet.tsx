/**
 * Hoja para retirar efectivo (banco → efectivo, p. ej. en un cajero) o depositarlo
 * (efectivo → banco), con la comisión opcional que cobra el banco. La API registra la
 * transferencia y la comisión como gasto en "Comisiones bancarias".
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { ApiError } from '@/lib/api-client';
import { hoyIso } from '@/lib/dates';
import { formatearDinero, textoACentavos } from '@/lib/money';
import { type Cuenta, useCuentas, useMovimientoEfectivo } from '../api';

/** `retiro`: el dinero entra al efectivo · `deposito`: el dinero sale del efectivo. */
export type ModoEfectivo = 'retiro' | 'deposito';

interface CashMovementSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  modo: ModoEfectivo;
  /** Cuenta desde la que se abrió la hoja (de efectivo o no); la otra se elige en la hoja. */
  cuenta: Cuenta;
}

/**
 * Hoja de retiro o depósito. Si la cuenta abierta es de efectivo se elige el banco; si es un
 * banco, se elige la cuenta de efectivo.
 */
export function CashMovementSheet({ abierto, onCerrar, modo, cuenta }: CashMovementSheetProps) {
  const cuentas = useCuentas();
  const registrar = useMovimientoEfectivo();
  const [otraId, setOtraId] = useState('');
  const [monto, setMonto] = useState('');
  const [comision, setComision] = useState('');
  const [fecha, setFecha] = useState(hoyIso());
  const [error, setError] = useState<string | null>(null);

  const esEfectivo = cuenta.type === 'cash';
  // Del otro lado va una cuenta de efectivo (si la abierta no lo es) o cualquier otra que no lo sea.
  const opciones = (cuentas.data ?? []).filter((c) => c.id !== cuenta.id && (c.type === 'cash') !== esEfectivo);
  const esRetiro = modo === 'retiro';
  // Mientras el usuario no elija otra, se usa la primera opción disponible.
  const otraElegida = otraId || String(opciones[0]?.id ?? '');

  // Cada vez que se abre, el formulario empieza limpio.
  useEffect(() => {
    if (!abierto) return;
    setOtraId('');
    setMonto('');
    setComision('');
    setFecha(hoyIso());
    setError(null);
  }, [abierto]);

  /** Valida y registra el movimiento de efectivo. */
  const alRegistrar = () => {
    const centavos = textoACentavos(monto);
    const centavosComision = textoACentavos(comision || '0');
    if (!centavos) return setError('Escribe el monto');
    if (centavosComision === null) return setError('Revisa la comisión');
    if (!otraElegida) return setError(esEfectivo ? 'Elige la cuenta del banco' : 'Elige la cuenta de efectivo');

    const otra = Number(otraElegida);
    // Retiro: banco → efectivo. Depósito: efectivo → banco.
    const efectivoId = esEfectivo ? cuenta.id : otra;
    const bancoId = esEfectivo ? otra : cuenta.id;
    registrar.mutate(
      {
        fromAccountId: esRetiro ? bancoId : efectivoId,
        toAccountId: esRetiro ? efectivoId : bancoId,
        amountCents: centavos,
        feeCents: centavosComision,
        date: fecha,
      },
      {
        onSuccess: () => {
          avisar({
            mensaje: `${esRetiro ? 'Retiro' : 'Depósito'} de ${formatearDinero(centavos)} registrado`,
          });
          onCerrar();
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo registrar'),
      },
    );
  };

  const etiquetaOtra = esEfectivo
    ? esRetiro
      ? 'Retirado de'
      : 'Depositado en'
    : esRetiro
      ? 'Efectivo que recibe'
      : 'Efectivo de donde sale';

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo={esRetiro ? 'Retirar efectivo' : 'Depositar efectivo'}>
      <div className="flex flex-col gap-4 pb-2">
        {cuentas.isSuccess && opciones.length === 0 ? (
          <p className="rounded-xl bg-superficie-2 px-4 py-3 text-sm text-texto-suave">
            {esEfectivo
              ? 'Primero crea la cuenta del banco desde Cuentas.'
              : 'Primero crea una cuenta de tipo Efectivo desde Cuentas.'}
          </p>
        ) : (
          <>
            <Select
              etiqueta={etiquetaOtra}
              value={otraElegida}
              onChange={(e) => setOtraId(e.target.value)}
              opciones={opciones.map((c) => ({ valor: c.id, etiqueta: c.name }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <MoneyField etiqueta="Monto" value={monto} onChange={(e) => setMonto(e.target.value)} />
              <MoneyField
                etiqueta="Comisión"
                placeholder="Opcional"
                value={comision}
                onChange={(e) => setComision(e.target.value)}
              />
            </div>
            <Input etiqueta="Fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            <p className="text-apagado text-xs">
              Es una transferencia entre tus cuentas: no cuenta como ingreso ni gasto. La comisión se registra como
              gasto del banco.
            </p>
            {error && (
              <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
                {error}
              </p>
            )}
            <Button tamano="lg" ancho cargando={registrar.isPending} onClick={alRegistrar}>
              {esRetiro ? 'Registrar retiro' : 'Registrar depósito'}
            </Button>
          </>
        )}
      </div>
    </Sheet>
  );
}
