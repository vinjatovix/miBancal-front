import type { ReminderSelectionTarget } from '../../../reminders/utils/reminderForm';
import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export type SelectionReminderBlock =
  | 'empty'
  | 'severalBeds'
  | 'unsaved'
  | 'notLiving';

export type SelectionReminderPlan =
  | { readonly ok: true; readonly selection: ReminderSelectionTarget }
  | { readonly ok: false; readonly reason: SelectionReminderBlock };

interface NamedBed {
  readonly name: string;
}

function isEligible(crop: CropPlacementItem): boolean {
  return crop.isNew !== true && isLivingGrowthStatus(crop.growthStatus);
}

function compareByPosition(
  left: CropPlacementItem,
  right: CropPlacementItem
): number {
  return (
    left.position.y - right.position.y ||
    left.position.x - right.position.x ||
    left.id.localeCompare(right.id)
  );
}

export function planSelectionReminder(
  selectedCrops: readonly CropPlacementItem[],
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
