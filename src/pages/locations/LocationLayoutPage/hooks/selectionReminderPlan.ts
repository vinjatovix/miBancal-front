import type { ReminderSelectionTarget } from '../../../reminders/utils/reminderForm';
import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import { isPlacedCrop } from '../../../../shared/utils/placedCrop';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';

export type SelectionReminderBlock =
  'empty' | 'severalBeds' | 'unsaved' | 'notLiving';

export type SelectionReminderPlan =
  | { readonly ok: true; readonly selection: ReminderSelectionTarget }
  | { readonly ok: false; readonly reason: SelectionReminderBlock };

interface NamedBed {
  readonly name: string;
}

function isEligible(crop: UnplacedCrop): boolean {
  return crop.isNew !== true && isLivingGrowthStatus(crop.growthStatus);
}

const UNPLACED_POSITION = {
  x: Number.MAX_SAFE_INTEGER,
  y: Number.MAX_SAFE_INTEGER
};

function sortPosition(crop: UnplacedCrop) {
  return isPlacedCrop(crop) ? crop.position : UNPLACED_POSITION;
}

function compareByPosition(left: UnplacedCrop, right: UnplacedCrop): number {
  const leftPosition = sortPosition(left);
  const rightPosition = sortPosition(right);
  return (
    leftPosition.y - rightPosition.y ||
    leftPosition.x - rightPosition.x ||
    left.id.localeCompare(right.id)
  );
}

export function planSelectionReminder(
  selectedCrops: readonly UnplacedCrop[],
  bedsById: ReadonlyMap<string, NamedBed>
): SelectionReminderPlan {
  if (selectedCrops.length === 0) return { ok: false, reason: 'empty' };

  const bedIds = new Set(selectedCrops.map((crop) => crop.bedId));
  if (bedIds.size > 1) return { ok: false, reason: 'severalBeds' };

  const eligible = selectedCrops.filter(isEligible).sort(compareByPosition);
  if (eligible.length === 0) {
    const hasUnsaved = selectedCrops.some((crop) => crop.isNew === true);
    return { ok: false, reason: hasUnsaved ? 'unsaved' : 'notLiving' };
  }

  const [{ bedId }] = eligible;
  return {
    ok: true,
    selection: {
      bedId,
      bedName: bedsById.get(bedId)?.name,
      plantInstanceIds: eligible.map((crop) => crop.id),
      plantNames: eligible.map((crop) => crop.commonName),
      skippedCount: selectedCrops.length - eligible.length
    }
  };
}
