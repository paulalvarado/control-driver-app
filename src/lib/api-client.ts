/**
 * Cliente HTTP de la API de Control Driver.
 *
 * - Usa `fetch` con `credentials: 'include'` para enviar la cookie de sesión httpOnly.
 * - En desarrollo `VITE_API_URL` está vacío y las peticiones van a `/api` (proxy de Vite).
 * - Las respuestas exitosas tienen la forma `{ data }`; se devuelve solo `data`.
 * - Los errores `{ error: { code, message, details } }` se convierten en `ApiError`.
 */

/** URL base de la versión 1 de la API. */
const URL_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;

/** Códigos de error que devuelve la API, más `NETWORK_ERROR` para fallos de conexión. */
export type CodigoErrorApi =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR';

/** Error tipado de la API. `details` trae los errores por campo en validaciones. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: CodigoErrorApi,
    message: string,
    readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** true si la sesión no es válida (la app debe volver al login). */
  get esNoAutorizado() {
    return this.status === 401;
  }

  /** true si el usuario entró con una contraseña temporal y debe cambiarla antes de seguir. */
  get requiereCambioDeContrasena() {
    return this.code === 'PASSWORD_CHANGE_REQUIRED';
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Hace una petición a la API y devuelve el campo `data` de la respuesta.
 *
 * @param metodo Método HTTP.
 * @param ruta Ruta relativa a `/api/v1`, por ejemplo `/auth/me`.
 * @param cuerpo Objeto que se envía como JSON (opcional).
 * @throws {ApiError} Si la API responde con error o no hay conexión.
 */
async function solicitar<T>(metodo: Metodo, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: metodo,
      credentials: 'include',
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Sin conexión con el servidor. Revisa tu internet.');
  }

  const json = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = json?.error;
    throw new ApiError(
      respuesta.status,
      error?.code ?? 'INTERNAL_ERROR',
      error?.message ?? `Error inesperado (${respuesta.status})`,
      error?.details,
    );
  }

  return json?.data as T;
}

/** Métodos de conveniencia del cliente. */
export const api = {
  get: <T>(ruta: string) => solicitar<T>('GET', ruta),
  post: <T>(ruta: string, cuerpo: unknown = {}) => solicitar<T>('POST', ruta, cuerpo),
  put: <T>(ruta: string, cuerpo: unknown) => solicitar<T>('PUT', ruta, cuerpo),
  patch: <T>(ruta: string, cuerpo: unknown) => solicitar<T>('PATCH', ruta, cuerpo),
  delete: <T>(ruta: string) => solicitar<T>('DELETE', ruta),
};
