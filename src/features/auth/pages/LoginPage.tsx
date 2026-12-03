/**
 * Pantalla de inicio de sesión (administrador y conductores), con acceso al registro por
 * invitación.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { m, useAnimationControls } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { sacudida, variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Logo } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/api-client';
import { useIniciarSesion, useSesion } from '../api';
import type { EstadoRedireccion } from '../components/RequireAuth';
import { type DatosLogin, esquemaLogin } from '../schemas';

/**
 * Formulario de login. Si ya hay sesión, redirige al inicio. Ante un error, la tarjeta se
 * sacude y se muestra el mensaje de la API (credenciales, bloqueo por intentos o red).
 */
export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as EstadoRedireccion | null)?.desde ?? '/';

  const { data: sesion } = useSesion();
  const iniciarSesion = useIniciarSesion();
  const controlesTarjeta = useAnimationControls();
  const [verContrasena, setVerContrasena] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DatosLogin>({ resolver: zodResolver(esquemaLogin) });

  if (sesion) return <Navigate to={destino} replace />;

  /** Envía las credenciales; en caso de error sacude la tarjeta. */
  const alEnviar = handleSubmit((datos) => {
    iniciarSesion.mutate(datos, {
      onSuccess: () => navigate(destino, { replace: true }),
      onError: () => controlesTarjeta.start(sacudida),
    });
  });

  const mensajeError =
    iniciarSesion.error instanceof ApiError
      ? iniciarSesion.error.message
      : iniciarSesion.error
        ? 'Error inesperado'
        : null;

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
            <h1 className="font-bold font-display text-[28px] tracking-tight">Control Driver</h1>
            <p className="text-apagado text-sm">Inicia sesión para continuar</p>
          </div>
        </m.div>

        <m.div variants={variantesElemento}>
          <m.form
            animate={controlesTarjeta}
            onSubmit={alEnviar}
            noValidate
            className="flex flex-col gap-4 rounded-3xl border border-borde bg-superficie p-6"
          >
            <Input
              etiqueta="Usuario"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              error={errors.username?.message}
              {...register('username')}
            />
            <Input
              etiqueta="Contraseña"
              type={verContrasena ? 'text' : 'password'}
              autoComplete="current-password"
              error={errors.password?.message}
              adorno={
                <button
                  type="button"
                  onClick={() => setVerContrasena((v) => !v)}
                  aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="flex size-10 items-center justify-center rounded-lg text-apagado hover:text-texto"
                >
                  {verContrasena ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              }
              {...register('password')}
            />

            {mensajeError && (
              <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
                {mensajeError}
              </p>
            )}

            <Button
              type="submit"
              tamano="lg"
              ancho
              cargando={iniciarSesion.isPending}
              icono={<LogIn className="size-5" aria-hidden="true" />}
            >
              Entrar
            </Button>
          </m.form>
        </m.div>

        <m.p variants={variantesElemento} className="text-center text-apagado text-sm">
          ¿Tienes un código de invitación?{' '}
          <Link to="/registro" className="font-medium text-acento">
            Crea tu cuenta
          </Link>
        </m.p>
      </m.div>
    </main>
  );
}
