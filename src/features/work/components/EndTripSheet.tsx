/**
 * Hoja "Terminar viaje": tarifa con el teclado numérico, forma de cobro, plataforma y comisión
 * (sugerida con el % configurado, editable). Con un toque en "Guardar" se crean el ingreso y la
 * comisión en la API (a través de la cola de salida).
 */
import { Banknote, Landmark } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AmountKeypad } from '@/components/ui/AmountKeypad';
import { Button } from '@/components/ui/Button';
import { MoneyField } from '@/components/ui/MoneyField';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { centavosATexto } from '@/features/transactions/lib/amount-input';
import { cn } from '@/lib/cn';
import { textoACentavos } from '@/lib/money';
import { terminarViaje } from '../controller';
import type { Plataforma } from '../store';

const PLATAFORMAS = [
  { valor: 'indriver', etiqueta: 'inDriver' },
  { valor: 'private', etiqueta: 'Particular' },
] as const;

interface EndTripSheetProps {
  abierto: boolean;
  onCerrar: () => void;
  plataforma: Plataforma;
  /** Comisión sugerida en puntos básicos. */
  comisionBp: number;
}

/**
 * Hoja de cierre del viaje.
 */
export function EndTripSheet({ abierto, onCerrar, plataforma: inicial, comisionBp }: EndTripSheetProps) {
  const [tarifa, setTarifa] = useState('');
  const [pago, setPago] = useState<'cash' | 'transfer'>('cash');
  const [plataforma, setPlataforma] = useState<Plataforma>(inicial);
  const [comision, setComision] = useState('');
  const [comisionEditada, setComisionEditada] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    setTarifa('');
    setPago('cash');
    setPlataforma(inicial);
    setComision('');
    setComisionEditada(false);
  }, [abierto, inicial]);

  const tarifaCentavos = textoACentavos(tarifa || '0') ?? 0;
  // La comisión sugerida sigue a la tarifa mientras no se edite a mano.
  const sugerida = plataforma === 'indriver' ? Math.round((tarifaCentavos * comisionBp) / 10_000) : 0;
  const comisionCentavos = comisionEditada ? (textoACentavos(comision || '0') ?? 0) : sugerida;

  /** Guarda el cierre del viaje. */
  const guardar = async () => {
    setGuardando(true);
    try {
      await terminarViaje({
        fareCents: tarifaCentavos,
        paymentMethod: pago,
        commissionCents: comisionCentavos,
        platform: plataforma,
      });
      onCerrar();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Sheet abierto={abierto} onCerrar={onCerrar} titulo="Terminar viaje">
      <div className="flex flex-col gap-5 pb-2">
        <AmountKeypad valor={tarifa} onCambiar={setTarifa} etiqueta="Tarifa cobrada" />

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { valor: 'cash', etiqueta: 'Efectivo', icono: Banknote },
              { valor: 'transfer', etiqueta: 'Transferencia', icono: Landmark },
            ] as const
          ).map((o) => (
            <button
              key={o.valor}
              type="button"
              aria-pressed={pago === o.valor}
              onClick={() => setPago(o.valor)}
              className={cn(
                'flex h-14 items-center justify-center gap-2 rounded-2xl border font-semibold transition-colors',
                pago === o.valor ? 'border-acento bg-acento/15 text-acento' : 'border-borde-fuerte text-texto-suave',
              )}
            >
              <o.icono className="size-5" aria-hidden="true" /> {o.etiqueta}
            </button>
          ))}
        </div>

        <SegmentedControl
          etiqueta="Plataforma"
          opciones={PLATAFORMAS}
          valor={plataforma === 'other' ? 'private' : plataforma}
          onChange={(v) => setPlataforma(v)}
        />

        {plataforma === 'indriver' && (
          <MoneyField
            etiqueta={`Comisión de inDriver (sugerida ${(comisionBp / 100).toFixed(0)} %)`}
            value={comisionEditada ? comision : centavosATexto(sugerida)}
            onChange={(e) => {
              setComisionEditada(true);
              setComision(e.target.value);
            }}
          />
        )}

        <Button tamano="lg" ancho cargando={guardando} disabled={tarifaCentavos <= 0} onClick={guardar}>
          Guardar viaje
        </Button>
      </div>
    </Sheet>
  );
}
