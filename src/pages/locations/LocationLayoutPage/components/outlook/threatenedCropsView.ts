import { t } from '../../../../../i18n/core/t';
import type { OutlookCrop } from '../../../../../types/Location/AnomalyOutlook';
import type { OutlookScope } from '../../hooks/useOutlookFilters';

export interface CropWarningView {
  readonly code: string;
  readonly label: string;
  readonly description: string;
}

export interface ThreatenedCropItemView {
  readonly plantId: string;
  readonly plantName: string;
  readonly plantSlug: string;
  readonly count: number;
  readonly warnings: readonly CropWarningView[];
}

export interface BedCropsGroupView {
  readonly bedId: string;
  readonly bedName: string;
  readonly crops: readonly ThreatenedCropItemView[];
}

export interface CropsWithoutAnomalyView {
  readonly groups: readonly BedCropsGroupView[];
  readonly totalCrops: number;
}

export interface BedLookupInfo {
  readonly name: string;
}

export interface PlantLookupInfo {
  readonly name: string;
}

export interface OutlookCropContext {
  readonly bedsById: ReadonlyMap<string, BedLookupInfo>;
  readonly plantsById: ReadonlyMap<string, PlantLookupInfo>;
  readonly scope: OutlookScope;
  readonly filterBedId: string | null;
}

export const NO_CROP_CONTEXT: OutlookCropContext = {
  bedsById: new Map(),
  plantsById: new Map(),
  scope: 'all',
  filterBedId: null
};

export function describeCropWarning(warning: string): CropWarningView | null {
  if (warning !== 'greenhouse') return null;
  return {
    code: 'greenhouse',
    label: t('anomalyOutlook.affectedCrops.warnings.greenhouseBadge'),
    description: t('anomalyOutlook.affectedCrops.warnings.greenhouse')
  };
}

function knownWarnings(
  crops: readonly OutlookCrop[]
): readonly CropWarningView[] {
  const codes = new Set(crops.flatMap((crop) => crop.warnings));
  return [...codes]
    .map(describeCropWarning)
    .filter((warning): warning is CropWarningView => warning !== null);
}

export function distinctWarnings(
  crops: readonly ThreatenedCropItemView[]
): readonly CropWarningView[] {
  const byCode = new Map<string, CropWarningView>();
  for (const warning of crops.flatMap((crop) => crop.warnings)) {
    byCode.set(warning.code, warning);
  }
  return [...byCode.values()];
}

function groupBy(
  crops: readonly OutlookCrop[],
  keyOf: (crop: OutlookCrop) => string
): ReadonlyMap<string, readonly OutlookCrop[]> {
  const grouped = new Map<string, OutlookCrop[]>();
  for (const crop of crops) {
    const key = keyOf(crop);
    const group = grouped.get(key);
    if (group) {
      group.push(crop);
    } else {
      grouped.set(key, [crop]);
    }
  }
  return grouped;
}

function byName(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

function summarizePlants(
  crops: readonly OutlookCrop[],
  plantsById: ReadonlyMap<string, PlantLookupInfo>
): readonly ThreatenedCropItemView[] {
  return [...groupBy(crops, (crop) => crop.plantId)]
    .map(([plantId, plantCrops]) => {
      const plantSlug = plantCrops[0]?.plantSlug ?? plantId;
      return {
        plantId,
        plantName: plantsById.get(plantId)?.name || plantSlug,
        plantSlug,
        count: plantCrops.length,
        warnings: knownWarnings(plantCrops)
      };
    })
    .sort((a, b) => byName(a.plantName, b.plantName));
}

export function groupCropsByBed(
  crops: readonly OutlookCrop[],
  bedsById: ReadonlyMap<string, BedLookupInfo>,
  plantsById: ReadonlyMap<string, PlantLookupInfo>,
  filterBedId?: string | null
): readonly BedCropsGroupView[] {
  const matchingCrops = filterBedId
    ? crops.filter((crop) => crop.bedId === filterBedId)
    : crops;

  return [...groupBy(matchingCrops, (crop) => crop.bedId)]
    .map(([bedId, bedCrops]) => ({
      bedId,
      bedName: bedsById.get(bedId)?.name || bedId,
      crops: summarizePlants(bedCrops, plantsById)
    }))
    .sort((a, b) => byName(a.bedName, b.bedName));
}

export interface CropThreatEntry {
  readonly affectedCrops: readonly OutlookCrop[];
}

function threatensBed(entry: CropThreatEntry, bedId?: string | null): boolean {
  return bedId
    ? entry.affectedCrops.some((crop) => crop.bedId === bedId)
    : entry.affectedCrops.length > 0;
}

export function filterEntriesByScopeAndBed<T extends CropThreatEntry>(
  entries: readonly T[],
  scope: OutlookScope,
  filterBedId?: string | null
): readonly T[] {
  if (scope === 'all') {
    return entries;
  }
  return entries.filter((entry) => threatensBed(entry, filterBedId));
}

export function buildCropsWithoutAnomalyView(
  crops: readonly OutlookCrop[],
  bedsById: ReadonlyMap<string, BedLookupInfo>,
  plantsById: ReadonlyMap<string, PlantLookupInfo>,
  filterBedId?: string | null
): CropsWithoutAnomalyView | null {
  if (crops.length === 0) {
    return null;
  }

  const groups = groupCropsByBed(crops, bedsById, plantsById, filterBedId);
  const totalCrops = groups
    .flatMap((group) => group.crops)
    .reduce((total, crop) => total + crop.count, 0);

  if (totalCrops === 0) {
    return null;
  }

  return {
    groups,
    totalCrops
  };
}
