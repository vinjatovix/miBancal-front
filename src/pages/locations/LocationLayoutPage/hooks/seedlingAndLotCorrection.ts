import type { CropDetails } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  fieldsOf,
  isSameValue,
  type CorrectedField,
  type CorrectedValues
} from './layoutPlantingDraftCorrections';

const LINKED_FIELDS: ReadonlySet<CorrectedField> = new Set([
  'boughtSeedling',
  'seedLotId'
]);

export function fieldsRefusedOnReceived(
  details: CropDetails,
  changes: CorrectedValues
): readonly CorrectedField[] {
  if (!details.arrival) return [];
  return fieldsOf(changes).filter(
    (field) =>
      LINKED_FIELDS.has(field) &&
      changes[field] !== undefined &&
      !isSameValue(changes[field], details[field])
  );
}

function leavesLotOnSeedling(
  details: CropDetails,
  changes: CorrectedValues
): boolean {
  const { boughtSeedling, seedLotId } = { ...details, ...changes };
  return Boolean(boughtSeedling) && Boolean(seedLotId);
}

export function withLinkedLosses(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null
): readonly CorrectedField[] {
  const fields = fieldsOf(changes);
  const linked = fields.filter((field) => LINKED_FIELDS.has(field));
  const isLinkLost =
    linked.some((field) => lost.includes(field)) ||
    (details !== null && leavesLotOnSeedling(details, changes));
  if (!isLinkLost) return lost;
  return fields.filter(
    (field) => lost.includes(field) || linked.includes(field)
  );
}
