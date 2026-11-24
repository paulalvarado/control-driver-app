/**
 * Lista desplegable nativa con el estilo de la app. En el teléfono abre el selector del sistema,
 * que es el más cómodo y accesible.
 */
import { ChevronDown } from 'lucide-react';
import { type ComponentProps, useId } from 'react';
import { cn } from '@/lib/cn';

interface SelectProps extends ComponentProps<'select'> {
  etiqueta: string;
  error?: string;
  /** Opciones; también se pueden pasar como children (<option>). */
  opciones?: { valor: string | number; etiqueta: string }[];
  /** Texto de la opción vacía inicial (si se omite, no hay opción vacía). */
  vacio?: string;
}

/**
 * Select con etiqueta y error accesibles. Compatible con `register` de React Hook Form.
 */
export function Select({ etiqueta, error, opciones, vacio, className, id, children, ...props }: SelectProps) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="font-medium text-sm text-texto-suave">
        {etiqueta}
      </label>
      <div className="relative">
        <select
          id={idCampo}
          aria-invalid={error ? true : undefined}
          className={cn(
            'h-12 w-full appearance-none rounded-xl border bg-fondo pr-10 pl-4 text-[15px] text-texto outline-none transition-colors focus:border-acento/70',
            error ? 'border-peligro/70' : 'border-borde-fuerte',
            className,
          )}
          {...props}
        >
          {vacio !== undefined && <option value="">{vacio}</option>}
          {opciones?.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.etiqueta}
            </option>
          ))}
          {children}
        </select>
        <ChevronDown
          className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-3.5 size-4 text-apagado"
          aria-hidden="true"
        />
      </div>
      {error && (
        <p role="alert" className="text-peligro-suave text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
