/**
 * Registro de un conductor con código de invitación (`/registro`). El administrador comparte el
 * código o un enlace `/registro?codigo=ABCD-EFGH` que lo deja escrito.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { m, useAnimationControls } from 'motion/react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { sacudida, variantesElemento, variantesEscalonadas } from '@/components/motion/variants';
import { Logo } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError } from '@/lib/api-client';
import { useRegistrarse, useSesion } from '../api';
import { PasswordInput } from '../components/PasswordInput';
import { type DatosRegistro, type DatosRegistroFormulario, esquemaRegistro } from '../schemas';

/**
 * Formulario de registro. Los errores de la API se muestran en su campo (código inválido,
 * usuario en uso) o, si no son de un campo, debajo del formulario.
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const [parametros] = useSearchParams();
  const { data: sesion } = useSesion();
  const registrarse = useRegistrarse();
  const controles = useAnimationControls();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DatosRegistroFormulario, unknown, DatosRegistro>({
    resolver: zodResolver(esquemaRegistro),
    defaultValues: { code: parametros.get('codigo') ?? '', displayName: '', username: '' },
  });

  if (sesion) return <Navigate to="/" replace />;

  const alEnviar = handleSubmit((datos) =>
    registrarse.mutate(datos, {
      onSuccess: () => navigate('/', { replace: true }),
      onError: (error) => {
        controles.start(sacudida);
        const detalles = error instanceof ApiError ? error.details : undefined;
        if (detalles?.code) setError('code', { message: error.message });
        if (detalles?.username) setError('username', { message: error.message });
      },
    }),
  );

  const errorGeneral =
    registrarse.error instanceof ApiError
      ? registrarse.error.details?.code || registrarse.error.details?.username
        ? null
        : registrarse.error.message
      : registrarse.error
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
            <h1 className="font-bold font-display text-[28px] tracking-tight">Crea tu cuenta</h1>
            <p className="text-apagado text-sm">Necesitas el código de invitación que te compartieron</p>
          </div>
        </m.div>

        <m.div variants={variantesElemento}>
          <m.form
            animate={controles}
            onSubmit={alEnviar}
            noValidate
            className="flex flex-col gap-4 rounded-3xl border border-borde bg-superficie p-6"
          >
            <Input
              etiqueta="Código de invitación"
              placeholder="ABCD-EFGH"
              autoCapitalize="characters"
              autoComplete="one-time-code"
              spellCheck={false}
              className="font-mono uppercase tracking-widest"
              error={errors.code?.message}
              {...register('code')}
            />
            <Input
              etiqueta="Tu nombre (opcional)"
              autoComplete="name"
              error={errors.displayName?.message}
              {...register('displayName')}
            />
            <Input
              etiqueta="Usuario"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              error={errors.username?.message}
              {...register('username')}
            />
            <PasswordInput
              etiqueta="Contraseña"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <PasswordInput
              etiqueta="Repite la contraseña"
              autoComplete="new-password"
              error={errors.confirmacion?.message}
              {...register('confirmacion')}
            />

            {errorGeneral && (
              <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
                {errorGeneral}
              </p>
            )}

            <Button
              type="submit"
              tamano="lg"
              ancho
              cargando={registrarse.isPending}
              icono={<UserPlus className="size-5" aria-hidden="true" />}
            >
              Crear cuenta
            </Button>
          </m.form>
        </m.div>

        <m.p variants={variantesElemento} className="text-center text-apagado text-sm">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-acento">
            Inicia sesión
          </Link>
        </m.p>
      </m.div>
    </main>
  );
}
