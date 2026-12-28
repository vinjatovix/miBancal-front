import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { AnomalySummary } from '../../../types/Anomaly/Anomaly';
import type { GardenInputSummary } from '../../../types/GardenInput/GardenInput';
import {
  LOCATION_PERMISSIONS,
  type LocationPermission
} from '../../../types/Location/Location';
import type { PlantSummary } from '../../../types/Plants/PlantSummary';
import {
  LOG_GARDEN_STATUSES,
  NAME_STATUSES,
  type LogCrop,
  type LogGardenStatus,
  type NameState
} from './logGarden';
import { recordedText } from './logRecordedNames';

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
  readonly bedsStatus: LogGardenStatus;
  readonly areSharedBedsLoading: boolean;
  readonly areCropsLoading: boolean;
  readonly arePlantsLoading: boolean;
  readonly gardenInputs: LogCatalog<GardenInputSummary>;
  readonly anomalies: LogCatalog<AnomalySummary>;
}

export interface LogBedName {
  readonly name: string;
  readonly currentName?: string;
  readonly locationName?: string;
  readonly isDeleted: boolean;
}

interface RecordedBedNames {
  readonly bedName?: string;
  readonly locationName?: string;
  readonly permission?: LocationPermission;
}

function nameState<T>(value: T | undefined, isLoading: boolean): NameState<T> {
  if (value !== undefined) return { status: NAME_STATUSES.found, value };
  return {
    status: isLoading ? NAME_STATUSES.loading : NAME_STATUSES.unavailable
  };
}

function areBedsLoading(names: LogNames): boolean {
  return names.bedsStatus === LOG_GARDEN_STATUSES.loading;
}

function isSharedWith({ permission }: RecordedBedNames): boolean {
  return permission === LOCATION_PERMISSIONS.editor;
}

function isBedLoading(recorded: RecordedBedNames, names: LogNames): boolean {
  return isSharedWith(recorded)
    ? names.areSharedBedsLoading
    : areBedsLoading(names);
}

function activeBedName(
  recorded: RecordedBedNames,
  activeName: string,
  bedLocationName?: string
): LogBedName {
  const name = recordedText(recorded.bedName);
  const locationName = isSharedWith(recorded)
    ? (bedLocationName ?? recordedText(recorded.locationName))
    : undefined;
  if (name === undefined) {
    return {
      name: activeName,
      ...(locationName !== undefined ? { locationName } : {}),
      isDeleted: false
    };
  }
  const currentName = activeName.trim();
  return {
    name,
    currentName: currentName === name ? undefined : currentName,
    ...(locationName !== undefined ? { locationName } : {}),
    isDeleted: false
  };
}

function absentBedName(
  recorded: RecordedBedNames,
  names: LogNames
): LogBedName | undefined {
  const name = recordedText(recorded.bedName);
  const locationName = recordedText(recorded.locationName);
  return name === undefined
    ? undefined
    : {
        name,
        ...(locationName !== undefined ? { locationName } : {}),
        isDeleted:
          !isSharedWith(recorded) &&
          names.bedsStatus === LOG_GARDEN_STATUSES.success
      };
}

export function bedState(
  bedId: string,
  recorded: RecordedBedNames,
  names: LogNames
): NameState<LogBedName> {
  const bed = names.bedsById.get(bedId);
  if (bed) {
    return {
      status: NAME_STATUSES.found,
      value: activeBedName(recorded, bed.name, bed.locationName)
    };
  }
  if (isBedLoading(recorded, names)) return { status: NAME_STATUSES.loading };
  return nameState(absentBedName(recorded, names), false);
}

export function isDeletedBed(state: NameState<LogBedName>): boolean {
  return state.status === NAME_STATUSES.found && state.value.isDeleted;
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
    return { status: NAME_STATUSES.loading };
  }
  return nameState(crop, areBedsLoading(names) || names.areCropsLoading);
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
