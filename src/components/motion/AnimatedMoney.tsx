/**
 * Monto animado: al cambiar el valor, el número "cuenta" hasta el nuevo monto con un spring.
 * Si el sistema pide reducir movimiento, salta directo al valor final.
 */
import { m, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useEffect } from 'react';
import { formatearDinero } from '@/lib/money';

interface AnimatedMoneyProps {
  /** Monto en centavos. */
  centavos: number;
  /** Muestra "+" en positivos. */
  conSigno?: boolean;
  className?: string;
}

/**
 * Muestra un monto formateado que se anima al cambiar.
 */
export function AnimatedMoney({ centavos, conSigno = false, className }: AnimatedMoneyProps) {
  const reducirMovimiento = useReducedMotion();
  const valor = useSpring(centavos, { stiffness: 140, damping: 22 });
  const texto = useTransform(valor, (v) => formatearDinero(Math.round(v), { conSigno }));

  useEffect(() => {
    if (reducirMovimiento) valor.jump(centavos);
    else valor.set(centavos);
  }, [centavos, reducirMovimiento, valor]);

  return (
    <m.span className={className} aria-label={formatearDinero(centavos, { conSigno })}>
      {texto}
    </m.span>
  );
}
