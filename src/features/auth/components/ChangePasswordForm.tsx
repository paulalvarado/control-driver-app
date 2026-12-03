/**
 * Formulario de cambio de contraseña (contraseña actual, nueva y confirmación). Lo usan la
 * pantalla de cambio obligatorio y la hoja de "Mi cuenta".
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { ApiError } from '@/lib/api-client';
import { useCambiarContrasena } from '../api';
import { type DatosCambioContrasena, esquemaCambioContrasena } from '../schemas';
import { PasswordInput } from './PasswordInput';

interface ChangePasswordFormProps {
  /** Etiqueta del campo de la contraseña actual (p. ej. "Contraseña temporal"). */
  etiquetaActual?: string;
  /** Se llama al cambiarla con éxito. */
  alTerminar?: () => void;
}

/**
 * Valida en el cliente (largo, confirmación, distinta de la actual) y muestra el error de la API
 * en su campo (p. ej. "La contraseña actual no es correcta").
 */
export function ChangePasswordForm({ etiquetaActual = 'Contraseña actual', alTerminar }: ChangePasswordFormProps) {
  const cambiar = useCambiarContrasena();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DatosCambioContrasena>({ resolver: zodResolver(esquemaCambioContrasena) });

  const alEnviar = handleSubmit((datos) =>
    cambiar.mutate(datos, {
      onSuccess: () => alTerminar?.(),
      onError: (error) => {
        const detalles = error instanceof ApiError ? error.details : undefined;
        if (detalles?.currentPassword) setError('currentPassword', { message: error.message });
        else if (detalles?.newPassword) setError('newPassword', { message: error.message });
      },
    }),
  );

  const errorGeneral = cambiar.error instanceof ApiError && !cambiar.error.details ? cambiar.error.message : null;

  return (
    <form onSubmit={alEnviar} noValidate className="flex flex-col gap-4">
      <PasswordInput
        etiqueta={etiquetaActual}
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordInput
        etiqueta="Contraseña nueva"
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <PasswordInput
        etiqueta="Repite la contraseña nueva"
        autoComplete="new-password"
        error={errors.confirmacion?.message}
        {...register('confirmacion')}
      />
      <p className="text-apagado text-xs">Al menos 10 caracteres. Se cerrará tu sesión en los demás dispositivos.</p>
      {errorGeneral && (
        <p role="alert" className="rounded-xl bg-peligro/10 px-3 py-2 text-peligro-suave text-sm">
          {errorGeneral}
        </p>
      )}
      <Button
        type="submit"
        tamano="lg"
        ancho
        cargando={cambiar.isPending}
        icono={<KeyRound className="size-5" aria-hidden="true" />}
      >
        Cambiar contraseña
      </Button>
    </form>
  );
}
