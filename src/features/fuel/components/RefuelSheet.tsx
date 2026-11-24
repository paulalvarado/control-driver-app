/**
 * Hoja "Repostar": monto pagado, precio por galón (se recuerda el último), tanque lleno sí/no,
 * cuenta con que se pagó y odómetro opcional. Muestra en vivo los galones que resultan.
 */
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MoneyField } from '@/components/ui/MoneyField';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { Switch } from '@/components/ui/Switch';
import { avisar } from '@/components/ui/Toaster';
import { useCuentas } from '@/features/accounts/api';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { ApiError } from '@/lib/api-client';
import { textoACentavos } from '@/lib/money';
import { useUiStore } from '@/stores/ui.store';
import { useCombustible, useRegistrarRepostaje } from '../api';

/** Último precio por galón usado en este teléfono. */
const CLAVE_PRECIO = 'cd-ultimo-precio-galon';

/**
 * Hoja de repostaje (se abre desde Gasolina o desde el botón +).
 */
export function RefuelSheet({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const cuentas = useCuentas();
  const combustible = useCombustible();
  const registrar = useRegistrarRepostaje();
  const ultimaCuentaId = useUiStore((s) => s.ultimaCuentaId);
  const [monto, setMonto] = useState('');
  const [precio, setPrecio] = useState('');
  const [lleno, setLleno] = useState(true);
  const [cuentaId, setCuentaId] = useState<number | null>(null);
  const [odometro, setOdometro] = useState('');
  const [error, setError] = useState<string | null>(null);

  const listaCuentas = (cuentas.data ?? []).filter((c) => c.type !== 'platform_wallet');

  useEffect(() => {
    if (!abierto) return;
    setMonto('');
    const guardado = localStorage.getItem(CLAVE_PRECIO);
    setPrecio(guardado ?? '');
    setLleno(true);
    setOdometro('');
    setError(null);
  }, [abierto]);

  const montoC = textoACentavos(monto || '0') ?? 0;
  const precioC = textoACentavos(precio || '0') ?? 0;
  const galones = montoC > 0 && precioC > 0 ? montoC / precioC : 0;
  const cuenta =
    cuentaId ?? (listaCuentas.some((c) => c.id === ultimaCuentaId) ? ultimaCuentaId : (listaCuentas[0]?.id ?? null));

  /** Valida y registra. */
  const guardar = () => {
    if (!combustible.data?.vehicle) return setError('Primero registra tu vehículo en Gasolina');
    if (montoC <= 0) return setError('Escribe el monto pagado');
    if (precioC <= 0) return setError('Escribe el precio por galón');
    if (!cuenta) return setError('Elige la cuenta con que pagaste');
    const km = Number(odometro.replace(',', '.'));
    localStorage.setItem(CLAVE_PRECIO, centavosATexto(precioC));
    registrar.mutate(
      {
        amountCents: montoC,
        pricePerGallonCents: precioC,
        fullTank: lleno,
        accountId: cuenta,
        odometerM: km > 0 ? Math.round(km * 1000) : null,
      },
      {
        onSuccess: () => {
          avisar({ mensaje: `Repostaje de ${galones.toFixed(2)} gal registrado` });
          onCerrar();
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar'),
      },
    );
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo="Repostar">
      <div className="flex flex-col gap-4 pb-2">
        <div className="grid grid-cols-2 gap-3">
          <MoneyField etiqueta="Monto pagado" value={monto} onChange={(e) => setMonto(e.target.value)} />
          <MoneyField etiqueta="Precio por galón" value={precio} onChange={(e) => setPrecio(e.target.value)} />
        </div>
        <p className="cifras -mt-1 text-center text-texto-suave">
          {galones > 0 ? `${galones.toFixed(2)} galones` : ' '}
        </p>
        <div className="flex items-center justify-between rounded-2xl bg-superficie-2 px-4 py-3">
          <div>
            <p className="font-medium text-sm">Tanque lleno</p>
            <p className="text-apagado text-xs">Sirve para medir tu rendimiento real (km/galón).</p>
          </div>
          <Switch etiqueta="Tanque lleno" activo={lleno} onCambiar={setLleno} />
        </div>
        <Select
          etiqueta="Pagado con"
          value={cuenta ?? ''}
          onChange={(e) => setCuentaId(Number(e.target.value))}
          opciones={listaCuentas.map((c) => ({ valor: c.id, etiqueta: c.name }))}
        />
        <Input
          etiqueta="Odómetro en km (opcional)"
          inputMode="decimal"
          value={odometro}
          onChange={(e) => setOdometro(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-peligro-suave text-sm">
            {error}
          </p>
        )}
        <Button tamano="lg" ancho cargando={registrar.isPending} onClick={guardar}>
          Guardar repostaje
        </Button>
      </div>
    </Sheet>
  );
}
