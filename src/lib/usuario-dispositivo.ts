/**
 * Usuario dueño de los datos guardados en este teléfono (multiusuario, D-033).
 *
 * En un mismo teléfono puede entrar más de una cuenta. Lo que se guarda localmente (cola de
 * puntos GPS, caché de consultas, jornada activa, tutoriales vistos) es de quien lo generó: al
 * entrar otra cuenta no se le puede mostrar ni enviar a su nombre.
 *
 * Antes del modo multiusuario solo existía el administrador, que quedó como usuario 1; por eso
 * un teléfono sin dueño registrado se considera del usuario 1.
 */

/** Clave en localStorage. */
const CLAVE = 'cd-usuario';

/** Dueño asumido de los datos guardados antes del modo multiusuario. */
export const USUARIO_ANTERIOR = 1;

/** Id del último usuario que entró en este teléfono. */
export function usuarioDelDispositivo(): number {
  const guardado = Number(localStorage.getItem(CLAVE));
  return Number.isInteger(guardado) && guardado > 0 ? guardado : USUARIO_ANTERIOR;
}

/** Registra al usuario que acaba de entrar. */
export function fijarUsuarioDelDispositivo(id: number) {
  localStorage.setItem(CLAVE, String(id));
}
