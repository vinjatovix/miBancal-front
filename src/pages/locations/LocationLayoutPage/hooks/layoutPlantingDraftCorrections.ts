import type { CropDetails } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type {
  CropRemovals,
  NewCrop,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { isRemovedByMistake } from './layoutPlantingDraftRemovals';

export type CorrectedValues = Partial<
  Pick<CropDetails, 'sownAt' | 'seedLotId' | 'variety' | 'notes'>
>;

export type CorrectedField = keyof CorrectedValues;

type CorrectionDates = Pick<
  CropDetails,
  'sownAt' | 'plantedAt' | 'lastTransplantAt'
>;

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
  readonly dates: CorrectionDates;
  readonly version: number;
}

export interface LostCorrection {
  readonly cropName: string;
  readonly fields: readonly CorrectedField[];
}

export type CropDetailsById = ReadonlyMap<string, CropDetails>;
type CropsById = ReadonlyMap<string, UnplacedCrop>;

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

function withFields(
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

function withoutUnchangedFields(
  correction: CropCorrection
): CropCorrection | null {
  return withFields(
    correction,
    fieldsOf(correction.changes).filter(
      (field) => correction.changes[field] !== correction.base[field]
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

export function applyCreatedCorrections(
  created: readonly NewCrop[],
  transitions: readonly CropCorrectionTransition[],
  side: CorrectionSide
): readonly NewCrop[] {
  const valuesById = new Map(
    transitions.map((transition) => [
      transition.cropId,
      cropValuesOf(transition[side])
    ])
  );
  if (!created.some((crop) => valuesById.has(crop.id))) return created;
  return created.map((crop) => ({ ...crop, ...valuesById.get(crop.id) }));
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

function currentDetails(
  details: CropDetails | undefined,
  crop: UnplacedCrop | undefined
): CropDetails | null {
  return details && crop && details.version >= crop.version ? details : null;
}

function updatedWith(
  correction: CropCorrection,
  details: CropDetails
): CropCorrection | null {
  const { sownAt, plantedAt, lastTransplantAt, version } = details;
  const intact = withFields(
    correction,
    fieldsOf(correction.changes).filter(
      (field) => details[field] === correction.base[field]
    )
  );
  return (
    intact && {
      ...intact,
      dates: { sownAt, plantedAt, lastTransplantAt },
      version
    }
  );
}

export function deriveEffectiveCorrections(
  corrections: CropCorrections,
  removals: CropRemovals,
  detailsById: CropDetailsById,
  serverById: CropsById
): CropCorrections {
  const effective = new Map<string, CropCorrection>();
  for (const [id, correction] of corrections) {
    if (isRemovedByMistake(removals, id)) continue;
    const details = currentDetails(detailsById.get(id), serverById.get(id));
    const current = details ? updatedWith(correction, details) : correction;
    const changed = current && withoutUnchangedFields(current);
    if (changed) effective.set(id, changed);
  }
  return effective;
}

export function reconcileCorrections(
  corrections: CropCorrections,
  removals: CropRemovals,
  detailsById: CropDetailsById,
  serverById: CropsById
): {
  readonly kept: CropCorrections;
  readonly lost: readonly LostCorrection[];
} {
  const kept = new Map<string, CropCorrection>();
  const lost: LostCorrection[] = [];
  let changed = false;
  for (const [id, correction] of corrections) {
    const crop = serverById.get(id);
    const isMistake = isRemovedByMistake(removals, id);
    const details = currentDetails(detailsById.get(id), crop);
    if (crop && (isMistake || !details)) {
      kept.set(id, correction);
      continue;
    }
    const { cropName, base, changes } = correction;
    const fields = fieldsOf(changes);
    const intact = fields.filter((field) => details?.[field] === base[field]);
    const lostFields = fields.filter(
      (field) =>
        changes[field] !== base[field] &&
        details?.[field] !== base[field] &&
        details?.[field] !== changes[field]
    );
    const remaining = withFields(correction, intact);
    if (remaining) kept.set(id, remaining);
    if (lostFields.length > 0 && !isMistake) {
      lost.push({ cropName, fields: lostFields });
    }
    changed ||= remaining !== correction;
  }
  return { kept: changed ? kept : corrections, lost };
}
