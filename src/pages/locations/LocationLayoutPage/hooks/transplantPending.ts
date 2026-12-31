import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  expandToHoles,
  type HoleGroupingBeds
} from '../../../../shared/utils/sowingHole/holeSelection';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { withoutIds } from './interaction/sowingWork';
import type { TransplantCandidate } from './transplantPlan';
import type { TransplantSession } from './transplantSession';

export const PENDING_CHOICES = {
  leave: 'leave',
  bring: 'bring'
} as const;

export type PendingChoice =
  (typeof PENDING_CHOICES)[keyof typeof PENDING_CHOICES];

export function pendingOrigin(
  { plan, placement }: TransplantSession,
  beds: readonly Pick<ResolvedBed, 'id' | 'name'>[]
): string | null {
  const pendingIds = new Set(placement.pending);
  const [originId, ...otherIds] = new Set(
    plan.items
      .filter((crop) => pendingIds.has(crop.id))
      .map((crop) => crop.bedId)
  );
  if (otherIds.length > 0) return null;
  return beds.find((bed) => bed.id === originId)?.name ?? null;
}

export function travellersOf(
  { plan, placement }: TransplantSession,
  choice: PendingChoice | null
): readonly TransplantCandidate[] {
  return choice === PENDING_CHOICES.leave
    ? plan.items.filter((crop) => placement.positions.has(crop.id))
    : plan.items;
}

export function selectionLeftBehind(
  { placement }: TransplantSession,
  crops: readonly CropPlacementItem[],
  bedsById: HoleGroupingBeds
): ReadonlySet<string> {
  return withoutIds(
    expandToHoles(placement.pending, crops, bedsById),
    new Set(placement.positions.keys())
  );
}
