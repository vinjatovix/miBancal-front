import { createBrowserRouter, type RouteObject } from 'react-router-dom';

import ProtectedRoute from '../components/auth/ProtectedRoute';
import MainLayout from '../components/layout/MainLayout';
import { IS_DEV_TOOLS } from '../config/devTools';
import { IS_LOCATION_SHARING_ENABLED } from '../config/features';
import Home from '../pages/Home';
import NotFoundPage from '../pages/NotFoundPage';
import OfflinePage from '../pages/OfflinePage';
import RouteErrorFallback from '../pages/RouteErrorFallback';
import { authRoutes } from './authRoutes';
import { catalogRoutes } from './catalogRoutes';
import { gardenRoutes } from './gardenRoutes';
import { locationSharingRoutes } from './locationSharingRoutes';
import { LayoutErrorFallback } from './LayoutErrorFallback';
import { legalRoutes } from './legalRoutes';

function withLazyFallbacks(routeObjects: RouteObject[]): RouteObject[] {
  return routeObjects.map((route) => {
    const fallback = route.lazy ? { HydrateFallback: () => null } : {};
    if ('children' in route && route.children) {
      return {
        ...route,
        ...fallback,
        children: withLazyFallbacks(route.children)
      };
    }
    return {
      ...route,
      ...fallback
    };
  });
}

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/design-system',
        lazy: async () => {
          const [{ default: Component }] = await Promise.all([
            import('../pages/dev/DesignSystemPage/DesignSystemPage'),
            import('../i18n/messages/designSystem')
          ]);
          return { Component };
        }
      }
    ]
  : [];

export function createRoutes(
  isDevTools = IS_DEV_TOOLS,
  isLocationSharingEnabled = IS_LOCATION_SHARING_ENABLED
): RouteObject[] {
  const devChildren: RouteObject[] = isDevTools ? devRoutes : [];
  return withLazyFallbacks([
    {
      element: <MainLayout />,
      errorElement: <LayoutErrorFallback />,
      HydrateFallback: () => null,
      children: [
        {
          errorElement: <RouteErrorFallback />,
          children: [
            { path: '/', element: <Home /> },
            ...catalogRoutes(),
            ...gardenRoutes(),
            ...(isLocationSharingEnabled ? locationSharingRoutes() : []),
            ...authRoutes(),
            {
              path: '/admin',
              lazy: async () => {
                const { default: AdminDashboard } =
                  await import('../pages/admin/AdminDashboard');
                return {
                  Component: () => (
                    <ProtectedRoute requireAdmin={true}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  )
                };
              }
            },
            {
              path: '/settings',
              lazy: async () => {
                const [{ default: AccountSettings }] = await Promise.all([
                  import('../pages/settings/AccountSettings'),
                  import('../i18n/messages/settings')
                ]);
                return {
                  Component: () => (
                    <ProtectedRoute requireAdmin={false}>
                      <AccountSettings />
                    </ProtectedRoute>
                  )
                };
              }
            },
            ...legalRoutes(),
            ...devChildren,
            { path: '/offline', element: <OfflinePage /> },
            { path: '*', element: <NotFoundPage /> }
          ]
        }
      ]
    }
  ]);
}

export const routes: RouteObject[] = createRoutes();

export const router = createBrowserRouter(routes);
