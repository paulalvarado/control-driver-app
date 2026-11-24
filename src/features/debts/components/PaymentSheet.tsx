/**
 * Hoja para registrar el pago (o cobro) de una deuda. El pago crea su movimiento en la cuenta
 * elegida. El desglose en intereses y comisiones es opcional.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { useCuentas } from '@/features/accounts/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { ApiError } from '@/lib/api-client';
import { hoyIso } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import { useUiStore } from '@/stores/ui.store';
import { type Deuda, useRegistrarPago } from '../api';

interface PaymentSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  deuda: Deuda;
  /** Se llama cuando el pago deja la deuda saldada (para celebrarlo). */
  alSaldar?: () => void;
}

/**
 * Formulario de pago con monto sugerido = cuota (o el saldo si es menor).
 */
export function PaymentSheet({ abierto, onCerrar, deuda, alSaldar }: PaymentSheetProps) {
  const cuentas = useCuentas();
  const registrar = useRegistrarPago(deuda.id);
  const ultimaCuentaId = useUiStore((s) => s.ultimaCuentaId);

  const [monto, setMonto] = useState('');
  const [fecha, setFecha] = useState(hoyIso());
  const [cuentaId, setCuentaId] = useState('');
  const [conDesglose, setConDesglose] = useState(false);
  const [interes, setInteres] = useState('');
  const [comisiones, setComisiones] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Valores sugeridos cada vez que se abre.
  useEffect(() => {
    if (!abierto) return;
    const sugerido = deuda.installmentCents ? Math.min(deuda.installmentCents, deuda.balanceCents) : deuda.balanceCents;
    setMonto(centavosATexto(sugerido));
    setFecha(hoyIso());
    setCuentaId(String(deuda.defaultAccountId ?? ultimaCuentaId ?? cuentas.data?.[0]?.id ?? ''));
    setConDesglose(false);
    setInteres('');
    setComisiones('');
    setError(null);
  }, [abierto, deuda, ultimaCuentaId, cuentas.data]);

  const debo = deuda.direction === 'i_owe';

  /** Valida y registra el pago. */
  const alRegistrar = () => {
    const centavos = textoACentavos(monto);
    const centavosInteres = conDesglose ? textoACentavos(interes || '0') : 0;
    const centavosComisiones = conDesglose ? textoACentavos(comisiones || '0') : 0;
    if (!centavos) return setError('Escribe el monto del pago');
    if (centavosInteres === null || centavosComisiones === null) return setError('Revisa intereses y comisiones');
    if (!cuentaId) return setError('Elige la cuenta');

    registrar.mutate(
      {
        date: fecha,
        amountCents: centavos,
        interestCents: centavosInteres,
        feesCents: centavosComisiones,
        accountId: Number(cuentaId),
      },
      {
        onSuccess: (actualizada) => {
          onCerrar();
          if (actualizada.status === 'paid') alSaldar?.();
          else avisar({ mensaje: debo ? 'Pago registrado' : 'Cobro registrado' });
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo registrar'),
      },
    );
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo={debo ? 'Registrar pago' : 'Registrar cobro'}>
      <div className="flex flex-col gap-4 pb-2">
        <div className="grid grid-cols-2 gap-3">
          <MoneyField etiqueta="Monto" value={monto} onChange={(e) => setMonto(e.target.value)} />
          <Input etiqueta="Fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <Select
          etiqueta={debo ? 'Pagado desde' : 'Recibido en'}
          value={cuentaId}
          vacio="Elegir cuenta…"
          onChange={(e) => setCuentaId(e.target.value)}
          opciones={(cuentas.data ?? []).map((c) => ({ valor: c.id, etiqueta: c.name }))}
        />

        <label className="flex items-center justify-between gap-3 rounded-xl bg-superficie-2 px-4 py-3">
          <span>
            <span className="block font-medium text-sm">Desglosar intereses y comisiones</span>
            <span className="block text-apagado text-xs">Si no, todo el pago abona a capital</span>
          </span>
          <input
            type="checkbox"
            className="size-5 accent-[var(--color-acento)]"
            checked={conDesglose}
            onChange={(e) => setConDesglose(e.target.checked)}
          />
        </label>
        {conDesglose && (
          <div className="grid grid-cols-2 gap-3">
            <MoneyField etiqueta="Intereses" value={interes} onChange={(e) => setInteres(e.target.value)} />
            <MoneyField etiqueta="Comisiones" value={comisiones} onChange={(e) => setComisiones(e.target.value)} />
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
            {error}
          </p>
        )}
        <Button tamano="lg" ancho cargando={registrar.isPending} onClick={alRegistrar}>
          {debo ? 'Registrar pago' : 'Registrar cobro'}
        </Button>
      </div>
    </Sheet>
  );
}
