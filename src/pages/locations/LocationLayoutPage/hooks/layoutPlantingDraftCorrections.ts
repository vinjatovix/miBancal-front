import type { CropDetails } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { initialStatusFor } from '../../../../shared/utils/cropOrigin';
import type { BedType } from '../../../../types/Bed/Bed';
import type { NewCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { BoughtSeedling } from '../../../../types/PlantInstance/PlantInstance';

export type CorrectedValues = Partial<
  Pick<
    CropDetails,
    'sownAt' | 'sownHere' | 'boughtSeedling' | 'seedLotId' | 'variety' | 'notes'
  >
>;

export type CorrectedField = keyof CorrectedValues;

type CorrectionDates = Pick<CropDetails, 'sownAt' | 'lastTransplantAt'> & {
  readonly plantedAt: string | null;
  readonly arrivedAt: string | null;
};

export interface CropCorrection {
  readonly cropName: string;
  readonly base: CorrectedValues;
  readonly changes: CorrectedValues;
  readonly dates: CorrectionDates;
  readonly version: number;
}

export type CropCorrections = ReadonlyMap<string, CropCorrection>;

export const CORRECTION_SIDES = { from: 'from', to: 'to' } as const;

export type CorrectionSide =
  (typeof CORRECTION_SIDES)[keyof typeof CORRECTION_SIDES];

export interface CropCorrectionTransition {
  readonly cropId: string;
  readonly cropName: string;
  readonly from: CorrectedValues;
  readonly to: CorrectedValues;
  readonly previousStatus?: NewCrop['growthStatus'];
  readonly dates: CorrectionDates;
  readonly version: number;
}

export interface LostCorrection {
  readonly cropName: string;
  readonly fields: readonly CorrectedField[];
}

export type CropDetailsById = ReadonlyMap<string, CropDetails>;

type CorrectedValue = CorrectedValues[CorrectedField];

function isBoughtSeedling(value: CorrectedValue): value is BoughtSeedling {
  return typeof value === 'object' && value !== null;
}

export function isSameValue(a: CorrectedValue, b: CorrectedValue): boolean {
  if (!isBoughtSeedling(a) || !isBoughtSeedling(b)) return a === b;
  return (
    a.plantedAt === b.plantedAt &&
    Boolean(a.sownAtEstimated) === Boolean(b.sownAtEstimated) &&
    a.nursery === b.nursery
  );
}

export function correctionDatesOf({
  sownAt,
  boughtSeedling,
  arrival,
  lastTransplantAt
}: CropDetails): CorrectionDates {
  return {
    sownAt,
    plantedAt: boughtSeedling?.plantedAt ?? null,
    arrivedAt: arrival?.arrivedAt ?? null,
    lastTransplantAt
  };
}

export function fieldsOf(values: CorrectedValues): readonly CorrectedField[] {
  return Object.keys(values) as CorrectedField[];
}

export function onlyFields(
  values: CorrectedValues,
  fields: readonly CorrectedField[]
): CorrectedValues {
  return Object.fromEntries(fields.map((field) => [field, values[field]]));
}

export function cropValuesOf(
  values: CorrectedValues
): Partial<Pick<NewCrop, CorrectedField>> {
  return Object.fromEntries(
    fieldsOf(values).map((field) => [field, values[field] ?? undefined])
  );
}

export function withFields(
  correction: CropCorrection,
  fields: readonly CorrectedField[]
): CropCorrection | null {
  if (fields.length === 0) return null;
  if (fields.length === fieldsOf(correction.changes).length) return correction;
  return {
    ...correction,
    base: onlyFields(correction.base, fields),
    changes: onlyFields(correction.changes, fields)
  };
}

export function withoutUnchangedFields(
  correction: CropCorrection
): CropCorrection | null {
  return withFields(
    correction,
    fieldsOf(correction.changes).filter(
      (field) => !isSameValue(correction.changes[field], correction.base[field])
    )
  );
}

function correctedBy(
  current: CropCorrection | undefined,
  transition: CropCorrectionTransition,
  side: CorrectionSide
): CropCorrection | null {
  const origin = side === CORRECTION_SIDES.to ? transition.from : transition.to;
  return withoutUnchangedFields({
    cropName: transition.cropName,
    dates: current?.dates ?? transition.dates,
    version: current?.version ?? transition.version,
    base: { ...origin, ...current?.base },
    changes: { ...current?.changes, ...transition[side] }
  });
}

export function applyCorrections(
  corrections: CropCorrections,
  transitions: readonly CropCorrectionTransition[],
  side: CorrectionSide
): CropCorrections {
  if (transitions.length === 0) return corrections;
  const next = new Map(corrections);
  for (const transition of transitions) {
    const { cropId } = transition;
    const correction = correctedBy(next.get(cropId), transition, side);
    if (correction) next.set(cropId, correction);
    else next.delete(cropId);
  }
  return next;
}

function correctedStatus(
  crop: NewCrop,
  transition: CropCorrectionTransition,
  side: CorrectionSide,
  bedType: BedType | undefined
): NewCrop['growthStatus'] {
  const { sownHere } = transition[side];
  if (sownHere === undefined) return crop.growthStatus;
  if (side === CORRECTION_SIDES.from && transition.previousStatus) {
    return transition.previousStatus;
  }
  const hasInitialStatus =
    crop.growthStatus === initialStatusFor(bedType, crop);
  return hasInitialStatus
    ? initialStatusFor(bedType, { sownHere })
    : crop.growthStatus;
}

export function applyCreatedCorrections(
  created: readonly NewCrop[],
  transitions: readonly CropCorrectionTransition[],
  side: CorrectionSide,
  bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>
): readonly NewCrop[] {
  const transitionsById = new Map(
    transitions.map((transition) => [transition.cropId, transition])
  );
  if (!created.some((crop) => transitionsById.has(crop.id))) return created;
  return created.map((crop) => {
    const transition = transitionsById.get(crop.id);
    if (!transition) return crop;
    const bedType = bedsById?.get(crop.bedId)?.bedType;
    return {
      ...crop,
      ...cropValuesOf(transition[side]),
      growthStatus: correctedStatus(crop, transition, side, bedType)
    };
  });
}

export function withoutCorrections(
  corrections: CropCorrections,
  ids: Iterable<string>
): CropCorrections {
  const next = new Map(corrections);
  let changed = false;
  for (const id of ids) changed = next.delete(id) || changed;
  return changed ? next : corrections;
}

export function replaceCorrectedSeedLot(
  corrections: CropCorrections,
  oldId: string,
  newId: string | null
): CropCorrections {
  const affected = [...corrections].filter(
    ([, { changes }]) => changes.seedLotId === oldId
  );
  if (affected.length === 0) return corrections;
  const replaced = affected.map(([id, correction]) => {
    const changes = { ...correction.changes, seedLotId: newId };
    return [id, { ...correction, changes }] as const;
  });
  return new Map([...corrections, ...replaced]);
}
