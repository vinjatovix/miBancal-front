import type { RouteObject } from 'react-router-dom';

export function catalogRoutes(): RouteObject[] {
  return [
    {
      path: '/plants',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/plants/PlantsPage'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/plants/new',
      lazy: async () => {
        const [{ default: PlantCreatePage }, { EditorialRoute }] =
          await Promise.all([
            import('../pages/plants/PlantCreatePage'),
            import('../shared/auth/EditorialRoute'),
            import('../i18n/messages/features')
          ]);
        return {
          Component: () => (
            <EditorialRoute>
              <PlantCreatePage />
            </EditorialRoute>
          )
        };
      }
    },
    {
      path: '/plants/:slug',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/plants/PlantDetail/PlantDetail'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/plant-relations',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/plantRelations/PlantRelationsPage'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/families',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/families/FamilyList'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/families/new',
      lazy: async () => {
        const [{ default: FamilyCreatePage }, { EditorialRoute }] =
          await Promise.all([
            import('../pages/families/FamilyCreatePage'),
            import('../shared/auth/EditorialRoute'),
            import('../i18n/messages/features')
          ]);
        return {
          Component: () => (
            <EditorialRoute>
              <FamilyCreatePage />
            </EditorialRoute>
          )
        };
      }
    },
    {
      path: '/families/:id',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/families/FamilyDetail/FamilyDetail'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/anomalies',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/anomalies/AnomaliesPage'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/anomalies/new',
      lazy: async () => {
        const [{ default: AnomalyCreatePage }, { EditorialRoute }] =
          await Promise.all([
            import('../pages/anomalies/AnomalyCreatePage'),
            import('../shared/auth/EditorialRoute'),
            import('../i18n/messages/features')
          ]);
        return {
          Component: () => (
            <EditorialRoute>
              <AnomalyCreatePage />
            </EditorialRoute>
          )
        };
      }
    },
    {
      path: '/anomalies/:slug',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/anomalies/AnomalyDetail/AnomalyDetail'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/garden-inputs',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/gardenInputs/GardenInputsPage'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    },
    {
      path: '/garden-inputs/new',
      lazy: async () => {
        const [{ default: GardenInputCreatePage }, { EditorialRoute }] =
          await Promise.all([
            import('../pages/gardenInputs/GardenInputCreatePage'),
            import('../shared/auth/EditorialRoute'),
            import('../i18n/messages/features')
          ]);
        return {
          Component: () => (
            <EditorialRoute>
              <GardenInputCreatePage />
            </EditorialRoute>
          )
        };
      }
    },
    {
      path: '/garden-inputs/:slug',
      lazy: async () => {
        const [{ default: Component }] = await Promise.all([
          import('../pages/gardenInputs/GardenInputDetail/GardenInputDetailPage'),
          import('../i18n/messages/features')
        ]);
        return { Component };
      }
    }
  ];
}
