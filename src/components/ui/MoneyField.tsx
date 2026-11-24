/**
 * Campo para escribir montos con el teclado decimal del sistema. Guarda TEXTO (p. ej. "12.50");
 * la conversión a centavos se hace al enviar el formulario con `textoACentavos`.
 */
import type { ComponentProps } from 'react';
import { Input } from './Input';

interface MoneyFieldProps extends Omit<ComponentProps<typeof Input>, 'type' | 'inputMode'> {}

/**
 * Input con teclado decimal en móviles y el símbolo de moneda como pista.
 */
export function MoneyField({ placeholder = '0.00', ...props }: MoneyFieldProps) {
  return (
    <Input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder={placeholder}
      adorno={<span className="cifras px-3 text-apagado">USD</span>}
      {...props}
    />
  );
}
