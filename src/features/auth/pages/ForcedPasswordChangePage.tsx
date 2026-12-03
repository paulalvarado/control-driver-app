/**
 * Cambio de contraseña obligatorio: aparece cuando el administrador restableció la contraseña y
 * el conductor entró con la temporal. Hasta cambiarla, la API no deja usar nada más.
 */
import { m } from 'motion/react';
import { variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Logo } from '@/components/shared/Logo';
import { useCerrarSesion, useSesion } from '../api';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { nombreDe } from '../schemas';

/**
 * Pantalla completa (fuera del AppShell, como el login).
 */
export function ForcedPasswordChangePage() {
  const { data: sesion } = useSesion();
  const cerrarSesion = useCerrarSesion();

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <m.div
        variants={variantesEscalonadas}
        initial="inicial"
        animate="visible"
        className="flex w-full max-w-sm flex-col gap-8"
      >
        <m.div variants={variantesElemento} className="flex flex-col items-center gap-4 text-center">
          <Logo className="size-16" />
          <div>
            <h1 className="font-bold font-display text-[26px] tracking-tight">Crea tu contraseña</h1>
            <p className="text-apagado text-sm">
              {sesion ? `Hola, ${nombreDe(sesion)}. ` : ''}Entraste con una contraseña temporal: cámbiala por una tuya
              para continuar.
            </p>
          </div>
        </m.div>

        <m.div variants={variantesElemento} className="rounded-3xl border border-borde bg-superficie p-6">
          <ChangePasswordForm etiquetaActual="Contraseña temporal" />
        </m.div>

        <m.button
          variants={variantesElemento}
          type="button"
          onClick={() => cerrarSesion.mutate({})}
          className="text-apagado text-sm underline-offset-4 hover:underline"
        >
          Salir
        </m.button>
      </m.div>
    </main>
  );
}
