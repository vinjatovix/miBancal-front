import type { FamilyPlantItem } from '../../../src/types/Plants/Plant';
import { buildPlant } from './buildPlant';

export function buildFamilyPlantItem(
  overrides: Partial<FamilyPlantItem> = {}
): FamilyPlantItem {
  const { id, slug, identity } = buildPlant();
  return { id, slug, identity, status: 'ACTIVE', ...overrides };
}
