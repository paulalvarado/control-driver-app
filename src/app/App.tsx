/**
 * Componente raíz: proveedores globales, router y aviso de actualización de la PWA.
 */
import { RouterProvider } from 'react-router/dom';
import { UpdatePrompt } from '@/components/layout/UpdatePrompt';
import { Providers } from './providers';
import { router } from './router';

/**
 * Monta la aplicación. La pantalla de arranque mientras carga la primera ruta la define el
 * router (`HydrateFallback`).
 */
export function App() {
  return (
    <Providers>
      <RouterProvider router={router} />
      <UpdatePrompt />
    </Providers>
  );
}
