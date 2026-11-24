/**
 * Cuentas: total disponible y lista de cuentas con su saldo.
 */

import { Plus, Wallet } from 'lucide-react';
import { m } from 'motion/react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { AnimatedMoney } from '@/components/motion/AnimatedMoney';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState, ListSkeleton } from '@/components/shared/States';
import { Button } from '@/components/ui/Button';
import { useCuentas } from '../api';
import { AccountCard } from '../components/AccountCard';
import { AccountFormSheet } from '../components/AccountFormSheet';

/**
 * Página de cuentas. El total suma solo las cuentas activas incluidas en el patrimonio.
 */
export function AccountsPage() {
  const [verArchivadas, setVerArchivadas] = useState(false);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const cuentas = useCuentas(verArchivadas);

  const lista = cuentas.data ?? [];
  const total = lista.filter((c) => c.includeInTotal && !c.archived).reduce((suma, c) => suma + c.balanceCents, 0);

  return (
    <>
      <PageHeader
        titulo="Cuentas"
        subtitulo="Dónde está tu dinero"
        acciones={
          <Button
            data-tour="cuentas-nueva"
            icono={<Plus className="size-4" />}
            onClick={() => setFormularioAbierto(true)}
          >
            Nueva
          </Button>
        }
      />

      {cuentas.isPending ? (
        <ListSkeleton filas={3} />
      ) : cuentas.isError ? (
        <ErrorState mensaje={cuentas.error.message} onReintentar={() => cuentas.refetch()} />
      ) : lista.length === 0 ? (
        <EmptyState
          icono={Wallet}
          titulo="Crea tu primera cuenta"
          descripcion="Efectivo, cuenta del banco, tarjeta de crédito o billetera digital. Cada movimiento sale de una cuenta."
          accion={<Button onClick={() => setFormularioAbierto(true)}>Crear cuenta</Button>}
        />
      ) : (
        <m.div
          variants={variantesEscalonadas}
          initial="inicial"
          animate="visible"
          className="flex flex-col gap-3"
          data-tour="cuentas-lista"
        >
          <m.div variants={variantesElemento} className="mb-2">
            <p className="text-apagado text-sm">Total disponible</p>
            <AnimatedMoney centavos={total} className="cifras font-bold text-4xl tracking-tight" />
          </m.div>
          {lista.map((cuenta) => (
            <m.div key={cuenta.id} variants={variantesElemento}>
              <AccountCard cuenta={cuenta} />
            </m.div>
          ))}
        </m.div>
      )}

      <Button variante="fantasma" className="mt-4 w-full" onClick={() => setVerArchivadas((v) => !v)}>
        {verArchivadas ? 'Ocultar archivadas' : 'Ver también archivadas'}
      </Button>

      <AccountFormSheet abierto={formularioAbierto} onCerrar={() => setFormularioAbierto(false)} />
    </>
  );
}
