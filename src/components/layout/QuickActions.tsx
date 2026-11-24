/**
 * Acciones rápidas del botón "+": accesos grandes a lo que más se registra en el día (gasto,
 * ingreso, gasolina, recarga de inDriver y viaje a mano). Cada opción aparece escalonada.
 * También monta las hojas globales de repostaje y viaje manual.
 */
import { ArrowDownLeft, ArrowUpRight, CarTaxiFront, Fuel, type LucideIcon, Smartphone } from 'lucide-react';
import { m } from 'motion/react';
import { Sheet } from '@/components/ui/Sheet';
import { useCuentas } from '@/features/accounts/api';
import { RefuelSheet } from '@/features/fuel/components/RefuelSheet';
import { ManualTripSheet } from '@/features/work/components/ManualTripSheet';
import { useUiStore } from '@/stores/ui.store';
import { variantesElemento, variantesEscalonadas } from '../motion/variants';

interface Accion {
  /** Identificador (para el tutorial del botón +). */
  id: string;
  etiqueta: string;
  descripcion: string;
  icono: LucideIcon;
  color: string;
  alElegir: () => void;
}

/**
 * Hoja de acciones rápidas + hojas globales.
 */
export function QuickActions() {
  const abiertas = useUiStore((s) => s.accionesAbiertas);
  const setAbiertas = useUiStore((s) => s.setAccionesAbiertas);
  const hojaGlobal = useUiStore((s) => s.hojaGlobal);
  const setHojaGlobal = useUiStore((s) => s.setHojaGlobal);
  const abrirAltaRapida = useUiStore((s) => s.abrirAltaRapida);
  const cuentas = useCuentas();
  const billetera = cuentas.data?.find((c) => c.type === 'platform_wallet');

  const acciones: Accion[] = [
    {
      id: 'gasto',
      etiqueta: 'Gasto',
      descripcion: 'Comida, mantenimiento, otros',
      icono: ArrowUpRight,
      color: 'text-gasto bg-gasto/15',
      alElegir: () => abrirAltaRapida('expense'),
    },
    {
      id: 'gasolina',
      etiqueta: 'Gasolina',
      descripcion: 'Repostaje',
      icono: Fuel,
      color: 'text-gasto bg-gasto/15',
      alElegir: () => setHojaGlobal('repostaje'),
    },
    {
      id: 'recarga',
      etiqueta: 'Recarga inDriver',
      descripcion: 'Pasar saldo a la billetera',
      icono: Smartphone,
      color: 'text-serie-neutra bg-serie-neutra/15',
      alElegir: () => abrirAltaRapida('transfer', { toAccountId: billetera?.id, description: 'Recarga inDriver' }),
    },
    {
      id: 'viaje-manual',
      etiqueta: 'Viaje a mano',
      descripcion: 'Sin GPS',
      icono: CarTaxiFront,
      color: 'text-acento bg-acento/15',
      alElegir: () => setHojaGlobal('viaje-manual'),
    },
    {
      id: 'ingreso',
      etiqueta: 'Ingreso',
      descripcion: 'Propinas, bonos, otros',
      icono: ArrowDownLeft,
      color: 'text-acento bg-acento/15',
      alElegir: () => abrirAltaRapida('income'),
    },
  ];

  return (
    <>
      <Sheet abierto={abiertas} onCerrar={() => setAbiertas(false)} titulo="Registrar">
        <m.ul
          variants={variantesEscalonadas}
          initial="inicial"
          animate="visible"
          className="grid grid-cols-2 gap-3 pb-2"
        >
          {acciones.map((a, i) => (
            <m.li
              key={a.id}
              data-tour={`accion-${a.id}`}
              variants={variantesElemento}
              className={i === acciones.length - 1 ? 'col-span-2' : ''}
            >
              <m.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={a.alElegir}
                className="flex h-full w-full flex-col items-start gap-3 rounded-[20px] border border-borde bg-superficie-2 p-4 text-left"
              >
                <span className={`flex size-11 items-center justify-center rounded-2xl ${a.color}`}>
                  <a.icono className="size-6" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{a.etiqueta}</span>
                  <span className="block text-apagado text-xs">{a.descripcion}</span>
                </span>
              </m.button>
            </m.li>
          ))}
        </m.ul>
      </Sheet>
      <RefuelSheet abierto={hojaGlobal === 'repostaje'} onCerrar={() => setHojaGlobal(null)} />
      <ManualTripSheet abierto={hojaGlobal === 'viaje-manual'} onCerrar={() => setHojaGlobal(null)} />
    </>
  );
}
