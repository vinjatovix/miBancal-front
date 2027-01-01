import { useCallback, useMemo, useState } from 'react';

import type { ReminderSelectionTarget } from '../../../reminders/utils/reminderFormValues';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  planSelectionReminder,
  type SelectionReminderPlan
} from './selectionReminderPlan';

export interface UseLayoutSelectionReminderParams {
  readonly selectedCrops: readonly UnplacedCrop[];
  readonly beds: readonly ResolvedBed[];
  readonly isLocked: () => boolean;
}

export interface LayoutSelectionReminder {
  readonly plan: SelectionReminderPlan;
  readonly selection: ReminderSelectionTarget | null;
  readonly open: () => void;
  readonly close: () => void;
}

export function useLayoutSelectionReminder({
  selectedCrops,
  beds,
  isLocked
}: UseLayoutSelectionReminderParams): LayoutSelectionReminder {
  const [selection, setSelection] = useState<ReminderSelectionTarget | null>(
    null
  );
  const bedsById = useMemo(
    () => new Map(beds.map((bed) => [bed.id, bed])),
    [beds]
  );
  const plan = useMemo(
    () => planSelectionReminder(selectedCrops, bedsById),
    [selectedCrops, bedsById]
  );

  const open = useCallback(() => {
    if (plan.ok && !isLocked()) setSelection(plan.selection);
  }, [plan, isLocked]);

  const close = useCallback(() => setSelection(null), []);

  return { plan, selection, open, close };
}
