import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';
import type { GardenInputSummary } from '../../../types/GardenInput/GardenInput';
import type { PlantSummary } from '../../../types/Plants/PlantSummary';
import type { LogCrop, NameState } from './logGarden';

export interface LogCatalog<T> {
  readonly items: readonly T[];
  readonly bySlug: ReadonlyMap<string, T>;
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly retry: () => void;
}

export interface LogNames {
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, LogCrop>;
  readonly plantsById: ReadonlyMap<string, PlantSummary>;
  readonly areBedsLoading: boolean;
  readonly areCropsLoading: boolean;
  readonly arePlantsLoading: boolean;
  readonly gardenInputs: LogCatalog<GardenInputSummary>;
  readonly anomalies: LogCatalog<AnomalySummary>;
}

function nameState<T>(value: T | undefined, isLoading: boolean): NameState<T> {
  if (value !== undefined) return { status: 'found', value };
  return { status: isLoading ? 'loading' : 'unavailable' };
}

export function bedState(bedId: string, names: LogNames): NameState<BedOption> {
  return nameState(names.bedsById.get(bedId), names.areBedsLoading);
}

export function cropState(
  plantInstanceId: string | undefined,
  names: LogNames
): NameState<LogCrop> {
  const crop =
    plantInstanceId === undefined
      ? undefined
      : names.cropsById.get(plantInstanceId);
  if (crop && !crop.plantName && names.arePlantsLoading) {
    return { status: 'loading' };
  }
  return nameState(crop, names.areBedsLoading || names.areCropsLoading);
}

export function speciesState(
  plantId: string,
  names: LogNames
): NameState<string> {
  return nameState(
    names.plantsById.get(plantId)?.identity.name.primary,
    names.arePlantsLoading
  );
}
