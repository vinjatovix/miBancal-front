import type { RouteObject } from 'react-router-dom';

import ProtectedRoute from '../components/auth/ProtectedRoute';

export function locationSharingRoutes(): RouteObject[] {
  return [
    {
      path: '/invitations',
      lazy: async () => {
        const [{ default: InvitationsPage }] = await Promise.all([
          import('../pages/locationSharing/InvitationsPage'),
          import('../i18n/messages/locationSharing')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <InvitationsPage />
            </ProtectedRoute>
          )
        };
      }
    },
    {
      path: '/locations/:id/sharing',
      lazy: async () => {
        const [{ default: LocationSharingPage }] = await Promise.all([
          import('../pages/locationSharing/LocationSharingPage'),
          import('../i18n/messages/locationSharing')
        ]);
        return {
          Component: () => (
            <ProtectedRoute requireAdmin={false}>
              <LocationSharingPage />
            </ProtectedRoute>
          )
        };
      }
    }
  ];
}
