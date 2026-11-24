/**
 * Estructura de las pantallas autenticadas: contenido animado + barra inferior + hoja de
 * movimientos + avisos.
 */
import { Toaster } from '@/components/ui/Toaster';
import { TransactionSheet } from '@/features/transactions/components/TransactionSheet';
import { AnimatedOutlet } from './AnimatedOutlet';
import { BottomNav } from './BottomNav';

/**
 * Contenedor móvil centrado (máx. 512 px). El padding inferior deja espacio a la barra flotante.
 */
export function AppShell() {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-lg overflow-x-clip">
      <main className="px-5 pt-7 pb-32">
        <AnimatedOutlet />
      </main>
      <BottomNav />
      <TransactionSheet />
      <Toaster />
    </div>
  );
}
