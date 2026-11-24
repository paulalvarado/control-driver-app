/**
 * Pantalla de arranque mientras se verifica la sesión.
 */
import { m } from 'motion/react';
import { Logo } from './Logo';

/**
 * Logo centrado con un pulso suave. Anuncia "Cargando" a lectores de pantalla.
 */
export function SplashScreen() {
  return (
    <output className="flex min-h-dvh items-center justify-center" aria-label="Cargando">
      <m.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: [1, 1.04, 1] }}
        transition={{ opacity: { duration: 0.2 }, scale: { duration: 1.6, repeat: Number.POSITIVE_INFINITY } }}
      >
        <Logo className="size-16" />
      </m.div>
    </output>
  );
}
