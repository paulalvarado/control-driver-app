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

/** Usuario de acceso: 3–30 letras minúsculas, números, punto o guion (igual que la API). */
const zUsuario = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,30}$/, 'Usa de 3 a 30 letras, números, punto o guion (sin espacios)');

/** Contraseña nueva: al menos 10 caracteres. */
const zContrasenaNueva = z.string().min(10, 'Usa al menos 10 caracteres').max(200, 'Es demasiado larga');

/** Formulario de registro con código de invitación. */
export const esquemaRegistro = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ''))
      .pipe(z.string().length(8, 'El código tiene 8 caracteres (ABCD-EFGH)')),
    displayName: z.string().trim().max(60, 'Máximo 60 caracteres'),
    username: zUsuario,
    password: zContrasenaNueva,
    confirmacion: z.string(),
  })
  .refine((d) => d.password === d.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden' });

export type DatosRegistroFormulario = z.input<typeof esquemaRegistro>;
export type DatosRegistro = z.output<typeof esquemaRegistro>;

/** Formulario de cambio de contraseña. */
export const esquemaCambioContrasena = z
  .object({
    currentPassword: z.string().min(1, 'Ingresa tu contraseña actual'),
    newPassword: zContrasenaNueva,
    confirmacion: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmacion, { path: ['confirmacion'], message: 'Las contraseñas no coinciden' })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'Debe ser distinta de la actual',
  });

export type DatosCambioContrasena = z.infer<typeof esquemaCambioContrasena>;

/** Rol del usuario: el administrador además gestiona las cuentas de los conductores. */
export type RolUsuario = 'admin' | 'driver';

/** Usuario autenticado según `GET /auth/me`. */
export interface Sesion {
  id: number;
  username: string;
  displayName: string | null;
  role: RolUsuario;
  /** true tras un restablecimiento: debe cambiar la contraseña temporal antes de seguir. */
  mustChangePassword: boolean;
}

/** Nombre para mostrar: el visible si lo tiene, si no el usuario. */
export const nombreDe = (s: Pick<Sesion, 'displayName' | 'username'>) => s.displayName || s.username;
