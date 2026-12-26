import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type { CropGrowthStatus } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  fieldsOf,
  onlyFields,
  type CorrectedField,
  type CorrectedValues,
  type CropCorrectionTransition
} from './layoutPlantingDraftCorrections';
import {
  EDIT_ACTIONS,
  type CropStatusTransition,
  type EditAction
} from './useLayoutEditHistory';

type FindCrop = (id: string) => UnplacedCrop | null;

type RecordOf<T extends EditAction['type']> = Extract<EditAction, { type: T }>;

export function removalRecord(
  ids: readonly string[],
  removal: CropRemoval,
  findCrop: FindCrop
): RecordOf<typeof EDIT_ACTIONS.removeCrop> | null {
  const crops = ids
    .map((id) => findCrop(id))
    .filter((crop): crop is UnplacedCrop => crop !== null);
  if (crops.length === 0) return null;
  return {
    type: EDIT_ACTIONS.removeCrop,
    bedId: crops[0].bedId,
    crops,
    removal
  };
}

export function statusRecord(
  ids: readonly string[],
  status: CropGrowthStatus,
  findCrop: FindCrop
): RecordOf<typeof EDIT_ACTIONS.changeCropStatus> | null {
  const changes = ids.flatMap((cropId): CropStatusTransition[] => {
    const from = findCrop(cropId)?.growthStatus;
    return from && isKnownGrowthStatus(from) && from !== status
      ? [{ cropId, from, to: status }]
      : [];
  });
  return changes.length === 0
    ? null
    : { type: EDIT_ACTIONS.changeCropStatus, changes };
}

export interface CropToCorrect extends Omit<
  CropCorrectionTransition,
  'from' | 'to'
> {
  readonly values: Required<CorrectedValues>;
  readonly changedElsewhere: readonly CorrectedField[];
}

function correctionTransition(
  { values, changedElsewhere, ...crop }: CropToCorrect,
  changes: CorrectedValues
): CropCorrectionTransition | null {
  const fields = fieldsOf(changes).filter(
    (field) =>
      values[field] !== changes[field] && !changedElsewhere.includes(field)
  );
  if (fields.length === 0) return null;
  return {
    ...crop,
    from: onlyFields(values, fields),
    to: onlyFields(changes, fields)
  };
}

export function correctionRecord(
  crops: readonly CropToCorrect[],
  changes: CorrectedValues
): RecordOf<typeof EDIT_ACTIONS.correctCrops> | null {
  const corrections = crops
    .map((crop) => correctionTransition(crop, changes))
    .filter((transition) => transition !== null);
  return corrections.length === 0
    ? null
    : { type: EDIT_ACTIONS.correctCrops, corrections };
}
