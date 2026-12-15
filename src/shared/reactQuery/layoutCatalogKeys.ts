import type { PlantRoleScope } from './plantKeys';

export const layoutCatalogKeys = {
  all: ['layoutCatalog'] as const,
  allPlants: () => [...layoutCatalogKeys.all, 'plant'] as const,
  plantAnyScope: (plantId: string) =>
    [...layoutCatalogKeys.allPlants(), plantId] as const,
  plant: (plantId: string, scope: PlantRoleScope) =>
    [...layoutCatalogKeys.plantAnyScope(plantId), scope] as const,
  allRelations: () => [...layoutCatalogKeys.all, 'relations'] as const,
  relationsAnyScope: (plantId: string) =>
    [...layoutCatalogKeys.allRelations(), plantId] as const,
  relations: (plantId: string, scope: PlantRoleScope) =>
    [...layoutCatalogKeys.relationsAnyScope(plantId), scope] as const
};
