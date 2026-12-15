import type {
  FamilySummary,
  PlantFamilyRef
} from '../../../src/types/FamilySummary';
import type { PaginationResult } from '../../../src/types/Pagination';
import type { Plant } from '../../../src/types/Plants/Plant';
import type { PlantLayoutInfo } from '../../../src/types/Plants/PlantLayoutInfo';

export const DEFAULT_LAYOUT_PLANT_ID = '33333333-3333-4333-8333-333333333333';

export const SOLANACEAE_SUMMARY: FamilySummary = {
  id: '44444444-4444-4444-8444-444444444444',
  name: 'Solanáceas',
  slug: 'solanaceas'
};

export interface PlantLayoutInfoOverrides {
  readonly id?: string;
  readonly primaryName?: string;
  readonly scientificName?: string;
  readonly genus?: string | null;
  readonly family?: PlantFamilyRef;
  readonly spacingMin?: number;
}

export interface PlantLayoutFieldset extends PlantLayoutInfo {
  readonly identity: PlantLayoutInfo['identity'] & {
    readonly scientificName: string;
    readonly family: PlantFamilyRef;
  };
  readonly traits: Pick<Plant['traits'], 'lifecycle' | 'size' | 'spacingCm'>;
}

export interface PlantLayoutListResponse {
  readonly data: readonly PlantLayoutFieldset[];
  readonly pagination: PaginationResult;
}

function genusField(genus: string | null | undefined): { genus?: string } {
  if (genus === null) return {};
  return { genus: genus ?? 'Solanum' };
}

export function buildPlantLayoutInfo(
  overrides: PlantLayoutInfoOverrides = {}
): PlantLayoutFieldset {
  const spacingMin = overrides.spacingMin ?? 40;
  return {
    id: overrides.id ?? DEFAULT_LAYOUT_PLANT_ID,
    identity: {
      name: { primary: overrides.primaryName ?? 'Tomate' },
      scientificName: overrides.scientificName ?? 'Solanum lycopersicum',
      ...genusField(overrides.genus),
      family: overrides.family ?? SOLANACEAE_SUMMARY
    },
    traits: {
      lifecycle: 'annual',
      size: { height: { min: 60, max: 180 }, spread: { min: 40, max: 80 } },
      spacingCm: { min: spacingMin, max: spacingMin + 20 }
    }
  };
}

export function buildPlantLayoutListResponse(
  items: readonly PlantLayoutFieldset[],
  pagination: Partial<PaginationResult> = {}
): PlantLayoutListResponse {
  return {
    data: items,
    pagination: {
      page: 1,
      limit: 100,
      totalPages: 1,
      totalItems: items.length,
      ...pagination
    }
  };
}
