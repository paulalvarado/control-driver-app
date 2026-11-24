/**
 * Rutas de la app. Cada página se carga de forma diferida (`lazy`) para que el primer render
 * sea mínimo; el router espera a que el módulo cargue antes de navegar.
 *
 * Mapa de rutas: docs/arquitectura.md (sección Rutas).
 */
import { createBrowserRouter } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { SplashScreen } from '@/components/shared/SplashScreen';
import { RequireAuth } from '@/features/auth/components/RequireAuth';

export const router = createBrowserRouter([
  {
    // Ruta raíz sin componente: solo define la pantalla de arranque mientras carga la
    // primera página diferida.
    HydrateFallback: SplashScreen,
    children: [
      {
        path: '/login',
        lazy: () => import('@/features/auth/pages/LoginPage').then((m) => ({ Component: m.LoginPage })),
      },
      {
        // Todas las pantallas privadas pasan por RequireAuth y comparten el AppShell.
        Component: RequireAuth,
        children: [
          {
            Component: AppShell,
            children: [
              {
                index: true,
                lazy: () =>
                  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ Component: m.DashboardPage })),
              },
              {
                path: 'movimientos',
                lazy: () =>
                  import('@/features/transactions/pages/TransactionsPage').then((m) => ({
                    Component: m.TransactionsPage,
                  })),
              },
              {
                path: 'metas',
                lazy: () => import('@/features/goals/pages/GoalsPage').then((m) => ({ Component: m.GoalsPage })),
              },
              {
                path: 'cuentas',
                lazy: () =>
                  import('@/features/accounts/pages/AccountsPage').then((m) => ({ Component: m.AccountsPage })),
              },
              {
                path: 'cuentas/:id',
                lazy: () =>
                  import('@/features/accounts/pages/AccountDetailPage').then((m) => ({
                    Component: m.AccountDetailPage,
                  })),
              },
              {
                path: 'ajustes/categorias',
                lazy: () =>
                  import('@/features/categories/pages/CategoriesPage').then((m) => ({ Component: m.CategoriesPage })),
              },
              {
                path: 'ajustes',
                lazy: () =>
                  import('@/features/settings/pages/SettingsPage').then((m) => ({ Component: m.SettingsPage })),
              },
              {
                path: 'mas',
                lazy: () => import('@/features/settings/pages/MorePage').then((m) => ({ Component: m.MorePage })),
              },
            ],
          },
        ],
      },
      {
        path: '*',
        lazy: () => import('@/features/errors/pages/NotFoundPage').then((m) => ({ Component: m.NotFoundPage })),
      },
    ],
  },
]);
