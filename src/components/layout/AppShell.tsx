/**
 * Estructura de las pantallas autenticadas: contenido animado + barra inferior + hoja de
 * movimientos + acciones rápidas + avisos, y los procesos sin interfaz (modo trabajo y push).
 */
import { Toaster } from '@/components/ui/Toaster';
import { GuideRuntime } from '@/features/guide/components/GuideRuntime';
import { TransactionSheet } from '@/features/transactions/components/TransactionSheet';
import { WorkRuntime } from '@/features/work/components/WorkRuntime';
import { AnimatedOutlet } from './AnimatedOutlet';
import { BottomNav } from './BottomNav';
import { PushListener } from './PushListener';
import { QuickActions } from './QuickActions';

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
      <QuickActions />
      <WorkRuntime />
      <PushListener />
      <GuideRuntime />
      <Toaster />
    </div>
  );
}
