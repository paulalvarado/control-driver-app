/**
 * Hoja para registrar o corregir un viaje a mano (sin GPS): tarifa, fecha, forma de cobro,
 * plataforma, comisión y distancia opcional.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { useAjustes } from '@/features/settings/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { ApiError } from '@/lib/api-client';
import { hoyIso } from '@/lib/dates';
import { textoACentavos } from '@/lib/money';
import { useCorregirViaje, useViajeManual, type Viaje } from '../api';
import type { Plataforma } from '../store';

interface ManualTripSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Viaje a corregir; sin él, se registra uno nuevo. */
  viaje?: Viaje | null;
}

/**
 * Hoja de viaje manual o de corrección.
 */
export function ManualTripSheet({ abierto, onCerrar, viaje }: ManualTripSheetProps) {
  const crear = useViajeManual();
  const corregir = useCorregirViaje();
  const ajustes = useAjustes();
  const [tarifa, setTarifa] = useState('');
  const [fecha, setFecha] = useState(hoyIso());
  const [pago, setPago] = useState<'cash' | 'transfer'>('cash');
  const [plataforma, setPlataforma] = useState<Plataforma>('indriver');
  const [comision, setComision] = useState<string | null>(null);
  const [km, setKm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!abierto) return;
    setTarifa(viaje ? centavosATexto(viaje.fareCents) : '');
    setFecha(viaje?.date ?? hoyIso());
    setPago(viaje?.paymentMethod ?? 'cash');
    setPlataforma(viaje?.platform ?? 'indriver');
    setComision(viaje ? centavosATexto(viaje.commissionCents) : null);
    setKm('');
    setError(null);
  }, [abierto, viaje]);

  const tarifaCentavos = textoACentavos(tarifa || '0');
  const bp = ajustes.data?.defaultCommissionBp ?? 1000;
  const sugerida = plataforma === 'indriver' && tarifaCentavos ? Math.round((tarifaCentavos * bp) / 10_000) : 0;
  const comisionCentavos = comision === null ? sugerida : textoACentavos(comision || '0');

  /** Valida y guarda. */
  const guardar = () => {
    if (!tarifaCentavos) return setError('Escribe la tarifa');
    if (comisionCentavos === null) return setError('Comisión inválida');
    const datos = {
      fareCents: tarifaCentavos,
      paymentMethod: pago,
      platform: plataforma,
      commissionCents: plataforma === 'indriver' ? comisionCentavos : 0,
    };
    const alTerminar = {
      onSuccess: () => {
        avisar({ mensaje: viaje ? 'Viaje corregido' : 'Viaje registrado' });
        onCerrar();
      },
      onError: (e: Error) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar'),
    };
    if (viaje) corregir.mutate({ id: viaje.id, ...datos }, alTerminar);
    else {
      const distancia = Number(km.replace(',', '.'));
      crear.mutate(
        { ...datos, date: fecha, distanceM: distancia > 0 ? Math.round(distancia * 1000) : undefined },
        alTerminar,
      );
    }
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo={viaje ? 'Corregir viaje' : 'Viaje a mano'}>
      <div className="flex flex-col gap-4 pb-2">
        <MoneyField etiqueta="Tarifa cobrada" value={tarifa} onChange={(e) => setTarifa(e.target.value)} />
        <SegmentedControl
          etiqueta="Plataforma"
          opciones={[
            { valor: 'indriver', etiqueta: 'inDriver' },
            { valor: 'private', etiqueta: 'Particular' },
          ]}
          valor={plataforma === 'other' ? 'private' : plataforma}
          onChange={setPlataforma}
        />
        <SegmentedControl
          etiqueta="Forma de cobro"
          opciones={[
            { valor: 'cash', etiqueta: 'Efectivo' },
            { valor: 'transfer', etiqueta: 'Transferencia' },
          ]}
          valor={pago}
          onChange={setPago}
        />
        {plataforma === 'indriver' && (
          <MoneyField
            etiqueta={`Comisión de inDriver (sugerida ${(bp / 100).toFixed(0)} %)`}
            value={comision ?? centavosATexto(sugerida)}
            onChange={(e) => setComision(e.target.value)}
          />
        )}
        {!viaje && (
          <div className="grid grid-cols-2 gap-3">
            <Input
              etiqueta="Fecha"
              type="date"
              value={fecha}
              max={hoyIso()}
              onChange={(e) => setFecha(e.target.value)}
            />
            <Input etiqueta="Km (opcional)" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} />
          </div>
        )}
        {error && (
          <p role="alert" className="text-peligro-suave text-sm">
            {error}
          </p>
        )}
        <Button tamano="lg" ancho cargando={crear.isPending || corregir.isPending} onClick={guardar}>
          Guardar
        </Button>
      </div>
    </Sheet>
  );
}
