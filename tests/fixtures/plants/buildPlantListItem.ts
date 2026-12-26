import type { PlantListItem } from '../../../src/types/Plants/Plant';
import type { PlantEcologicalTraits } from '../../../src/types/Plants/PlantMutation';
import { buildPlant } from './buildPlant';

export function buildPlantListItem(
  overrides: Partial<PlantListItem> = {}
): PlantListItem {
  const { id, slug, identity, traits, image, likesCount } = buildPlant();
  return {
    id,
    slug,
    identity,
    traits,
    image,
    likesCount,
    status: 'ACTIVE',
    ...overrides
  };
}

export function buildPlantListItemWithEcological(
  ecological: PlantEcologicalTraits | undefined
): PlantListItem {
  const item = buildPlantListItem();
  return { ...item, traits: { ...item.traits, ecological } };
}
