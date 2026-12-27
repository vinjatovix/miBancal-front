import { useCallback, useMemo, useState } from 'react';

import type { ReminderSelectionTarget } from '../../../reminders/utils/reminderForm';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  planSelectionReminder,
  type SelectionReminderPlan
} from './selectionReminderPlan';

import { useSharedLocationId } from './sharedLocation';

export interface UseLayoutSelectionReminderParams {
  readonly selectedCrops: readonly UnplacedCrop[];
  readonly beds: readonly ResolvedBed[];
}

export interface LayoutSelectionReminder {
  readonly isOffered: boolean;
  readonly plan: SelectionReminderPlan;
  readonly selection: ReminderSelectionTarget | null;
  readonly open: () => void;
  readonly close: () => void;
}

export function useLayoutSelectionReminder({
  selectedCrops,
  beds
}: UseLayoutSelectionReminderParams): LayoutSelectionReminder {
  const isOffered = useSharedLocationId() === undefined;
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
    if (plan.ok) setSelection(plan.selection);
  }, [plan]);

  const close = useCallback(() => setSelection(null), []);

  return { isOffered, plan, selection, open, close };
}
