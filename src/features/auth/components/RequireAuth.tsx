/**
 * Protección de rutas: solo deja pasar si hay sesión; si no, redirige al login recordando
 * a qué página quería ir el usuario.
 */
import { Navigate, Outlet, useLocation } from 'react-router';
import { SplashScreen } from '@/components/shared/SplashScreen';
import { useSesion } from '../api';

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

  if (isPending) return <SplashScreen />;

  if (!sesion) {
    const estado: EstadoRedireccion = { desde: location.pathname + location.search };
    return <Navigate to="/login" replace state={estado} />;
  }

  return <Outlet />;
}
