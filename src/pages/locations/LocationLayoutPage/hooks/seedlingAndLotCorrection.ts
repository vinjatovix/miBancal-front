import type { CropDetails } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  fieldsOf,
  isSameValue,
  onlyFields,
  type CorrectedField,
  type CorrectedValues
} from './layoutPlantingDraftCorrections';

const LINKED_FIELDS: ReadonlySet<CorrectedField> = new Set([
  'boughtSeedling',
  'seedLotId'
]);

function isRefusableOnReceived(
  field: CorrectedField,
  { sownHere }: CorrectedValues
): boolean {
  return field === 'sownHere' ? sownHere === true : LINKED_FIELDS.has(field);
}

export function fieldsRefusedOnReceived(
  details: CropDetails,
  changes: CorrectedValues,
  today: string
): readonly CorrectedField[] {
  if (!details.arrival) return [];
  const refused = fieldsOf(changes).filter(
    (field) =>
      isRefusableOnReceived(field, changes) &&
      changes[field] !== undefined &&
      !isSameValue(changes[field], details[field])
  );
  return withLinkedLosses(refused, changes, details, today);
}

function leavesLotOnSeedling(
  details: CropDetails,
  changes: CorrectedValues
): boolean {
  const { boughtSeedling, seedLotId } = { ...details, ...changes };
  return Boolean(boughtSeedling) && Boolean(seedLotId);
}

function withSeedlingAndLotLosses(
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

function withSeedlingLostToSowing(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null
): readonly CorrectedField[] {
  const isConfirmedElsewhere =
    lost.includes('sownHere') || Boolean({ ...details, ...changes }.sownHere);
  const isSeedlingLost =
    Boolean(changes.boughtSeedling) && isConfirmedElsewhere;
  return isSeedlingLost ? [...lost, 'boughtSeedling'] : lost;
}

function isSowingLost(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null
): boolean {
  const { sownHere, boughtSeedling } = changes;
  if (sownHere === undefined) return false;
  if (lost.includes('boughtSeedling')) return true;
  if (!sownHere) return !boughtSeedling && lost.includes('sownAt');
  return Boolean({ ...details, ...changes }.boughtSeedling);
}

function withOriginLosses(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null
): readonly CorrectedField[] {
  const linked = withSeedlingAndLotLosses(
    withSeedlingLostToSowing(lost, changes, details),
    changes,
    details
  );
  if (!isSowingLost(linked, changes, details)) return linked;
  return fieldsOf(changes).filter(
    (field) => field === 'sownHere' || linked.includes(field)
  );
}

function fieldsThatConfirmFutureSowing(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null,
  today: string
): readonly CorrectedField[] {
  const kept = onlyFields(
    changes,
    fieldsOf(changes).filter((field) => !lost.includes(field))
  );
  const { sownHere, sownAt } = { ...details, ...kept };
  if (!sownHere || !sownAt || sownAt <= today) return [];
  return kept.sownHere ? ['sownHere', 'boughtSeedling'] : ['sownAt'];
}

export function withLinkedLosses(
  lost: readonly CorrectedField[],
  changes: CorrectedValues,
  details: CropDetails | null,
  today: string
): readonly CorrectedField[] {
  const linked = withOriginLosses(lost, changes, details);
  const refused = fieldsThatConfirmFutureSowing(
    linked,
    changes,
    details,
    today
  );
  if (refused.length === 0) return linked;
  const everyLoss = withOriginLosses([...linked, ...refused], changes, details);
  return fieldsOf(changes).filter((field) => everyLoss.includes(field));
}
