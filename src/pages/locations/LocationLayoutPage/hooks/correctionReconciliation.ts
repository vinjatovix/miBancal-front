import type { CropDetails } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type {
  CropRemovals,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  correctionDatesOf,
  fieldsOf,
  isSameValue,
  withFields,
  withoutUnchangedFields,
  type CorrectedField,
  type CropCorrection,
  type CropCorrections,
  type CropDetailsById,
  type LostCorrection
} from './layoutPlantingDraftCorrections';
import { isRemovedByMistake } from './layoutPlantingDraftRemovals';
import { withLinkedLosses } from './seedlingAndLotCorrection';

type CropsById = ReadonlyMap<string, UnplacedCrop>;

interface SortedFields {
  readonly pending: readonly CorrectedField[];
  readonly lost: readonly CorrectedField[];
}

function currentDetails(
  details: CropDetails | undefined,
  crop: UnplacedCrop | undefined
): CropDetails | null {
  return details && crop && details.version >= crop.version ? details : null;
}

function sortFields(
  { base, changes }: CropCorrection,
  details: CropDetails | null,
  today: string
): SortedFields {
  const fields = fieldsOf(changes);
  const hasServerValue = (
    field: CorrectedField,
    values: CropCorrection['base']
  ) => details !== null && isSameValue(details[field], values[field]);

  const changedElsewhere = fields.filter(
    (field) =>
      !isSameValue(changes[field], base[field]) &&
      !hasServerValue(field, base) &&
      !hasServerValue(field, changes)
  );
  const lost = withLinkedLosses(
    changedElsewhere,
    changes,
    details,
    today
  ).filter((field) => !hasServerValue(field, changes));
  return {
    lost,
    pending: fields.filter(
      (field) => hasServerValue(field, base) && !lost.includes(field)
    )
  };
}

function updatedWith(
  correction: CropCorrection,
  details: CropDetails,
  today: string
): CropCorrection | null {
  const pending = withFields(
    correction,
    sortFields(correction, details, today).pending
  );
  return (
    pending && {
      ...pending,
      dates: correctionDatesOf(details),
      version: details.version
    }
  );
}

export function deriveEffectiveCorrections(
  corrections: CropCorrections,
  removals: CropRemovals,
  detailsById: CropDetailsById,
  serverById: CropsById,
  today: string
): CropCorrections {
  const effective = new Map<string, CropCorrection>();
  for (const [id, correction] of corrections) {
    if (isRemovedByMistake(removals, id)) continue;
    const details = currentDetails(detailsById.get(id), serverById.get(id));
    const current = details
      ? updatedWith(correction, details, today)
      : correction;
    const changed = current && withoutUnchangedFields(current);
    if (changed) effective.set(id, changed);
  }
  return effective;
}

export function reconcileCorrections(
  corrections: CropCorrections,
  removals: CropRemovals,
  detailsById: CropDetailsById,
  serverById: CropsById,
  today: string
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
    const sorted = sortFields(correction, details, today);
    const remaining = withFields(correction, sorted.pending);
    if (remaining) kept.set(id, remaining);
    if (sorted.lost.length > 0 && !isMistake) {
      lost.push({ cropName: correction.cropName, fields: sorted.lost });
    }
    changed ||= remaining !== correction;
  }
  return { kept: changed ? kept : corrections, lost };
}
