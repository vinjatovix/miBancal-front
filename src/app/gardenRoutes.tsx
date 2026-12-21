import type { RouteObject } from 'react-router-dom';

import ProtectedRoute from '../components/auth/ProtectedRoute';

export function gardenRoutes(): RouteObject[] {
  return [
    {
      path: '/locations',
      lazy: async () => {
        const [{ default: LocationsPage }] = await Promise.all([
          import('../pages/settings/locations/LocationsPage'),
          import('../i18n/messages/locations')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <LocationsPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/reminders',
      lazy: async () => {
        const [{ default: RemindersPage }] = await Promise.all([
          import('../pages/reminders/RemindersPage'),
          import('../i18n/messages/reminders')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <RemindersPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/cultivation-log',
      lazy: async () => {
        const [{ default: CultivationLogPage }] = await Promise.all([
          import('../pages/cultivationLog/CultivationLogPage'),
          import('../i18n/messages/cultivationLog'),
          import('../i18n/messages/plantRelations')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <CultivationLogPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/seeds',
      lazy: async () => {
        const [{ default: SeedsPage }] = await Promise.all([
          import('../pages/seeds/SeedsPage'),
          import('../i18n/messages/seeds'),
          import('../i18n/messages/plantRelations')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <SeedsPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/locations/:id/layout',
      lazy: async () => {
        const [{ default: LocationLayoutPage }] = await Promise.all([
          import('../pages/locations/LocationLayoutPage/LocationLayoutPage'),
          import('../i18n/messages/anomalyOutlook'),
          import('../i18n/messages/beds'),
          import('../i18n/messages/locations'),
          import('../i18n/messages/plantRelations'),
          import('../i18n/messages/reminders'),
          import('../i18n/messages/seeds'),
          import('../i18n/messages/weather')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <LocationLayoutPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/settings/locations',
      lazy: async () => {
        const [{ default: LocationsPage }] = await Promise.all([
          import('../pages/settings/locations/LocationsPage'),
          import('../i18n/messages/locations')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <LocationsPage />
            </ProtectedRoute>
          )
        };
      }
    }
  ];
}
