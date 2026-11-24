/**
 * Campo de texto con etiqueta, mensaje de error y adorno opcional a la derecha.
 * Compatible con React Hook Form (`{...register('campo')}`), porque reenvía `ref`.
 */
import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends ComponentProps<'input'> {
  /** Texto de la etiqueta visible. */
  etiqueta: string;
  /** Mensaje de error de validación (se anuncia a lectores de pantalla). */
  error?: string;
  /** Elemento a la derecha dentro del campo (por ejemplo, mostrar contraseña). */
  adorno?: ReactNode;
}

/**
 * Input accesible: asocia etiqueta y error con el campo mediante ids.
 */
export function Input({ etiqueta, error, adorno, className, id, ...props }: InputProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  const idError = `${idCampo}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="font-medium text-sm text-texto-suave">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          id={idCampo}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          className={cn(
            'h-12 w-full rounded-xl border bg-fondo px-4 text-[15px] text-texto outline-none transition-colors placeholder:text-apagado/70',
            'focus:border-acento/70',
            error ? 'border-peligro/70' : 'border-borde-fuerte',
            adorno && 'pr-12',
            className,
          )}
          {...props}
        />
        {adorno && <div className="absolute inset-y-0 right-1 flex items-center">{adorno}</div>}
      </div>
      {error && (
        <p id={idError} role="alert" className="text-peligro-suave text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
