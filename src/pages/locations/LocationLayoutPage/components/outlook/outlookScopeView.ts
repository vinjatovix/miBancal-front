import type {
  AnomalyOutlook,
  AnomalyOutlookAvailable,
  OutlookCrop
} from '../../../../../types/Location/AnomalyOutlook';
import type { PlantLayoutInfo } from '../../../../../types/Plants/PlantLayoutInfo';
import type { OutlookScope } from '../../hooks/useOutlookFilters';
import {
  filterEntriesByScopeAndBed,
  type CropThreatEntry,
  type PlantLookupInfo
} from './threatenedCropsView';

export interface ThreatGroups<T> {
  readonly prominent: readonly T[];
  readonly quiet: readonly T[];
  readonly unrated: readonly T[];
  readonly total: number;
}

export interface BedWithCrops {
  readonly id: string;
  readonly crops?: readonly unknown[];
}

export type CropsScopeState =
  | 'noLivingCropsInLocation'
  | 'noLivingCropsInBed'
  | 'noThreatsInScope'
  | 'threats';

export interface CropsScopeInput {
  readonly bedsWithCrops: ReadonlySet<string>;
  readonly bedId: string | null;
  readonly threatCount: number;
}

export function filterThreatGroups<T extends CropThreatEntry>(
  groups: ThreatGroups<T>,
  scope: OutlookScope,
  bedId: string | null
): ThreatGroups<T> {
  const prominent = filterEntriesByScopeAndBed(groups.prominent, scope, bedId);
  const quiet = filterEntriesByScopeAndBed(groups.quiet, scope, bedId);
  const unrated = filterEntriesByScopeAndBed(groups.unrated, scope, bedId);
  return {
    prominent,
    quiet,
    unrated,
    total: prominent.length + quiet.length + unrated.length
  };
}

function outlookCrops(
  outlook: AnomalyOutlookAvailable
): readonly OutlookCrop[] {
  return [
    ...outlook.emergenceWindows.flatMap((window) => window.affectedCrops),
    ...outlook.weatherRisks.flatMap((risk) => risk.affectedCrops),
    ...outlook.cropsWithoutAnomalyList
  ];
}

export function collectOutlookPlantIds(
  outlook: AnomalyOutlook | undefined
): readonly string[] {
  if (outlook?.status !== 'available') return [];
  return [...new Set(outlookCrops(outlook).map((crop) => crop.plantId))];
}

export function toPlantLookup(
  catalog: ReadonlyMap<string, PlantLayoutInfo | null>
): ReadonlyMap<string, PlantLookupInfo> {
  const lookup = new Map<string, PlantLookupInfo>();
  for (const [id, plant] of catalog) {
    if (plant) lookup.set(id, { name: plant.identity.name.primary });
  }
  return lookup;
}

export function collectBedsWithCrops(
  outlook: AnomalyOutlookAvailable,
  layoutBeds: readonly BedWithCrops[]
): ReadonlySet<string> {
  const planted = layoutBeds.filter((bed) => (bed.crops?.length ?? 0) > 0);
  return new Set([
    ...outlookCrops(outlook).map((crop) => crop.bedId),
    ...planted.map((bed) => bed.id)
  ]);
}

export function resolveCropsScopeState({
  bedsWithCrops,
  bedId,
  threatCount
}: CropsScopeInput): CropsScopeState {
  if (bedsWithCrops.size === 0) return 'noLivingCropsInLocation';
  if (bedId && !bedsWithCrops.has(bedId)) return 'noLivingCropsInBed';
  return threatCount === 0 ? 'noThreatsInScope' : 'threats';
}
