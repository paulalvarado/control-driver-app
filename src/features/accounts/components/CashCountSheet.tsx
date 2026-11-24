/**
 * Hoja para contar el efectivo (arqueo) billete por billete y moneda por moneda. Muestra la
 * diferencia con el saldo de la app y, al guardar, ajusta la cuenta al total contado (la API crea
 * un movimiento de ajuste por la diferencia).
 */
import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Money } from '@/components/shared/Money';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { avisar } from '@/components/ui/Toaster';
import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatearDinero } from '@/lib/money';
import { type Cuenta, useAjustarSaldo } from '../api';
import {
  type Conteo,
  cambiarCantidad,
  DENOMINACIONES_USD,
  type Denominacion,
  fijarCantidad,
  piezasConteo,
  totalConteo,
} from '../lib/cash-count';

interface CashCountSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  cuenta: Cuenta;
}

/** Grupos de la hoja: primero billetes, luego monedas. */
const GRUPOS: { titulo: string; tipo: Denominacion['tipo'] }[] = [
  { titulo: 'Billetes', tipo: 'billete' },
  { titulo: 'Monedas', tipo: 'moneda' },
];

/**
 * Hoja de conteo de efectivo con totales en vivo.
 */
export function CashCountSheet({ abierto, onCerrar, cuenta }: CashCountSheetProps) {
  const ajustar = useAjustarSaldo();
  const [conteo, setConteo] = useState<Conteo>({});
  const [error, setError] = useState<string | null>(null);

  // Cada conteo empieza de cero.
  useEffect(() => {
    if (!abierto) return;
    setConteo({});
    setError(null);
  }, [abierto]);

  const total = totalConteo(conteo);
  const diferencia = total - cuenta.balanceCents;
  const contoAlgo = piezasConteo(conteo) > 0;

  /** Guarda el conteo como saldo real de la cuenta. */
  const alGuardar = () => {
    if (diferencia === 0) {
      avisar({ mensaje: 'Tu efectivo cuadra con la app' });
      onCerrar();
      return;
    }
    ajustar.mutate(
      { id: cuenta.id, realBalanceCents: total },
      {
        onSuccess: () => {
          avisar({ mensaje: `Saldo ajustado a ${formatearDinero(total)}` });
          onCerrar();
        },
        onError: (e) => setError(e instanceof ApiError ? e.message : 'No se pudo guardar el conteo'),
      },
    );
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo="Contar efectivo">
      <div className="flex flex-col gap-5 pb-2">
        <p className="text-sm text-texto-suave">
          Cuenta lo que tienes en la mano. En la app hay{' '}
          <strong className="cifras">{formatearDinero(cuenta.balanceCents)}</strong>.
        </p>

        {GRUPOS.map((grupo) => (
          <section key={grupo.tipo} aria-label={grupo.titulo} className="flex flex-col gap-1">
            <h3 className="font-semibold text-apagado text-xs uppercase tracking-wide">{grupo.titulo}</h3>
            {DENOMINACIONES_USD.filter((d) => d.tipo === grupo.tipo).map((d) => (
              <FilaDenominacion
                key={d.id}
                denominacion={d}
                cantidad={conteo[d.id] ?? 0}
                onCambiar={(delta) => setConteo((c) => cambiarCantidad(c, d.id, delta))}
                onFijar={(cantidad) => setConteo((c) => fijarCantidad(c, d.id, cantidad))}
              />
            ))}
          </section>
        ))}

        {/* Resumen fijo al pie: total contado y diferencia con la app. */}
        <div className="sticky bottom-0 -mx-1 flex flex-col gap-3 rounded-2xl border border-borde-fuerte bg-superficie-2 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-apagado text-sm">Total contado</span>
            <Money centavos={total} className="font-bold text-2xl" />
          </div>
          {contoAlgo && (
            <p
              aria-live="polite"
              className={cn(
                'font-medium text-sm',
                diferencia === 0 ? 'text-acento' : diferencia < 0 ? 'text-gasto' : 'text-texto-suave',
              )}
            >
              {diferencia === 0
                ? 'Cuadra exacto con la app'
                : diferencia < 0
                  ? `Faltan ${formatearDinero(-diferencia)} respecto a la app`
                  : `Sobran ${formatearDinero(diferencia)} respecto a la app`}
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
              {error}
            </p>
          )}
          <Button tamano="lg" ancho disabled={!contoAlgo} cargando={ajustar.isPending} onClick={alGuardar}>
            {diferencia === 0 || !contoAlgo ? 'Listo' : 'Ajustar saldo al conteo'}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

/**
 * Fila de una denominación: valor, botones − / + y campo para escribir la cantidad directamente.
 */
function FilaDenominacion({
  denominacion,
  cantidad,
  onCambiar,
  onFijar,
}: {
  denominacion: Denominacion;
  cantidad: number;
  onCambiar: (delta: number) => void;
  onFijar: (cantidad: number) => void;
}) {
  const nombre = `${denominacion.tipo === 'billete' ? 'Billetes' : 'Monedas'} de ${denominacion.etiqueta}`;

  return (
    <div className="flex items-center gap-2 py-1">
      <span className="cifras w-14 font-semibold">{denominacion.etiqueta}</span>
      <button
        type="button"
        aria-label={`Quitar uno: ${nombre}`}
        disabled={cantidad === 0}
        onClick={() => onCambiar(-1)}
        className="flex size-11 items-center justify-center rounded-xl border border-borde bg-superficie text-texto-suave disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={nombre}
        value={cantidad === 0 ? '' : String(cantidad)}
        placeholder="0"
        onChange={(e) => onFijar(Number(e.target.value.replace(/\D/g, '') || 0))}
        onFocus={(e) => e.target.select()}
        className="cifras h-11 w-16 rounded-xl border border-borde-fuerte bg-fondo text-center font-semibold text-texto outline-none transition-colors focus:border-acento/70"
      />
      <button
        type="button"
        aria-label={`Agregar uno: ${nombre}`}
        onClick={() => onCambiar(1)}
        className="flex size-11 items-center justify-center rounded-xl border border-borde bg-superficie text-texto"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
      <Money
        centavos={denominacion.centavos * cantidad}
        className={cn('ml-auto text-sm', cantidad === 0 && 'text-apagado')}
      />
    </div>
  );
}
