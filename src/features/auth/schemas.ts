/**
 * Esquemas de validación del módulo de autenticación (mismas reglas que la API).
 */
import { z } from 'zod';

/** Formulario de inicio de sesión. */
export const esquemaLogin = z.object({
  username: z.string().trim().min(1, 'Ingresa tu usuario'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
});

export type DatosLogin = z.infer<typeof esquemaLogin>;

/** Usuario autenticado según `GET /auth/me`. */
export interface Sesion {
  username: string;
}
