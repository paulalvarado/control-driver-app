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
        path: '/registro',
        lazy: () => import('@/features/auth/pages/RegisterPage').then((m) => ({ Component: m.RegisterPage })),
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
                path: 'jornada',
                lazy: () => import('@/features/work/pages/WorkPage').then((m) => ({ Component: m.WorkPage })),
              },
              {
                path: 'jornada/:clientId',
                lazy: () =>
                  import('@/features/work/pages/ShiftDetailPage').then((m) => ({ Component: m.ShiftDetailPage })),
              },
              {
                path: 'viajes',
                lazy: () => import('@/features/work/pages/TripsPage').then((m) => ({ Component: m.TripsPage })),
              },
              {
                path: 'mapa',
                lazy: () => import('@/features/work/pages/LiveMapPage').then((m) => ({ Component: m.LiveMapPage })),
              },
              {
                path: 'gasolina',
                lazy: () => import('@/features/fuel/pages/FuelPage').then((m) => ({ Component: m.FuelPage })),
              },
              {
                path: 'deudas',
                lazy: () => import('@/features/debts/pages/DebtsPage').then((m) => ({ Component: m.DebtsPage })),
              },
              {
                path: 'deudas/nueva',
                lazy: () => import('@/features/debts/pages/DebtFormPage').then((m) => ({ Component: m.DebtFormPage })),
              },
              {
                path: 'deudas/:id',
                lazy: () =>
                  import('@/features/debts/pages/DebtDetailPage').then((m) => ({ Component: m.DebtDetailPage })),
              },
              {
                path: 'deudas/:id/editar',
                lazy: () => import('@/features/debts/pages/DebtFormPage').then((m) => ({ Component: m.DebtFormPage })),
              },
              {
                path: 'reportes',
                lazy: () => import('@/features/reports/pages/ReportsPage').then((m) => ({ Component: m.ReportsPage })),
              },
              {
                path: 'notificaciones',
                lazy: () =>
                  import('@/features/notifications/pages/NotificationsPage').then((m) => ({
                    Component: m.NotificationsPage,
                  })),
              },
              {
                path: 'tutoriales',
                lazy: () => import('@/features/guide/pages/GuidePage').then((m) => ({ Component: m.GuidePage })),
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
                path: 'cuenta',
                lazy: () => import('@/features/account/pages/AccountPage').then((m) => ({ Component: m.AccountPage })),
              },
              {
                path: 'conductores',
                lazy: () => import('@/features/admin/pages/DriversPage').then((m) => ({ Component: m.DriversPage })),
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
