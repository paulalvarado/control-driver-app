/**
 * Protección de rutas: solo deja pasar si hay sesión; si no, redirige al login recordando
 * a qué página quería ir el usuario. Si la sesión es de una contraseña temporal, muestra el
 * cambio de contraseña obligatorio antes de cualquier otra pantalla.
 */
import { useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { SplashScreen } from '@/components/shared/SplashScreen';
import { usuarioDelDispositivo } from '@/lib/usuario-dispositivo';
import { prepararDispositivo, useSesion } from '../api';

/** Pantalla de cambio obligatorio (carga diferida: casi nunca se usa). */
const CambioObligatorio = lazy(() =>
  import('../pages/ForcedPasswordChangePage').then((m) => ({ default: m.ForcedPasswordChangePage })),
);

/** Estado que se pasa al login para volver a la página original tras autenticarse. */
export interface EstadoRedireccion {
  desde?: string;
}

/**
 * Ruta "layout" que envuelve todas las pantallas privadas.
 */
export function RequireAuth() {
  const { data: sesion, isPending } = useSesion();
  const location = useLocation();
  const queryClient = useQueryClient();

  // La sesión vino de la cookie (no de un login en esta pantalla) y es de otra cuenta que la
  // última que usó el teléfono: se limpia lo local antes de mostrar nada.
  // `preparado` fuerza un nuevo render al terminar (el dueño del teléfono vive en localStorage).
  const [, setPreparado] = useState(0);
  // (Si la API aún no envía `id`, p. ej. durante un despliegue, no se toca nada.)
  const otroUsuario = typeof sesion?.id === 'number' && sesion.id !== usuarioDelDispositivo();
  useEffect(() => {
    if (sesion && otroUsuario) {
      void prepararDispositivo(queryClient, sesion).then(() => setPreparado((n) => n + 1));
    }
  }, [sesion, otroUsuario, queryClient]);

  if (isPending || otroUsuario) return <SplashScreen />;

  if (!sesion) {
    const estado: EstadoRedireccion = { desde: location.pathname + location.search };
    return <Navigate to="/login" replace state={estado} />;
  }

  if (sesion.mustChangePassword) {
    return (
      <Suspense fallback={<SplashScreen />}>
        <CambioObligatorio />
      </Suspense>
    );
  }

  return <Outlet />;
}
