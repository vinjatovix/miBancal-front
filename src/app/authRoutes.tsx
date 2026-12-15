import type { RouteObject } from 'react-router-dom';

import RouteErrorFallback from '../pages/RouteErrorFallback';

export function authRoutes(): RouteObject[] {
  return [
    {
      errorElement: <RouteErrorFallback />,
      lazy: async () => {
        const [{ default: AuthLayout }] = await Promise.all([
          import('../pages/auth/AuthLayout'),
          import('../i18n/messages/consent')
        ]);
        return { Component: AuthLayout };
      },
      children: [
        {
          path: '/login',
          lazy: async () => ({
            Component: (await import('../pages/auth/Login')).default
          })
        },
        {
          path: '/register',
          lazy: async () => ({
            Component: (await import('../pages/auth/Register')).default
          })
        },
        {
          path: '/activate',
          lazy: async () => ({
            Component: (await import('../pages/auth/Activate')).default
          })
        },
        {
          path: '/forgot-password',
          lazy: async () => ({
            Component: (
              await import('../pages/auth/ForgotPassword/ForgotPassword')
            ).default
          })
        },
        {
          path: '/reset-password',
          lazy: async () => ({
            Component: (
              await import('../pages/auth/ResetPassword/ResetPassword')
            ).default
          })
        }
      ]
    },
    {
      path: '/auth/github/callback',
      lazy: async () => ({
        Component: (await import('../pages/auth/GitHubCallback')).default
      })
    }
  ];
}
