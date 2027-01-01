import { useQueryClient } from '@tanstack/react-query';
import { useCallback, type JSX } from 'react';

import ReminderFormDialog from '../../../reminders/components/ReminderFormDialog/ReminderFormDialog';
import { useLocalToday } from '../../../../shared/hooks/useLocalToday';
import type { ReminderSelectionTarget } from '../../../reminders/utils/reminderFormValues';
import { t } from '../../../../i18n/core/t';
import { useAuth } from '../../../../shared/auth/useAuth';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { useToastActions } from '../../../../shared/toast/useToast';
import { invalidateSavedBeds } from '../hooks/layoutBedInvalidation';

export interface LayoutSelectionReminderDialogProps {
  readonly selection: ReminderSelectionTarget;
  readonly onClose: () => void;
}

export default function LayoutSelectionReminderDialog({
  selection,
  onClose
}: LayoutSelectionReminderDialogProps): JSX.Element {
  const today = useLocalToday();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { showSuccessToast } = useToastActions();
  const { bedId } = selection;

  const handleSaved = useCallback(() => {
    showSuccessToast(t('reminder.toast.created'));
    onClose();
  }, [showSuccessToast, onClose]);

  const handleGardenChanged = useCallback(() => {
    void invalidateSavedBeds(queryClient, userId, [bedId]);
    void queryClient.invalidateQueries({
      queryKey: locationKeys.lists(userId)
    });
  }, [queryClient, userId, bedId]);

  return (
    <ReminderFormDialog
      dialog={{ kind: 'selection', selection }}
      today={today}
      onClose={onClose}
      onSaved={handleSaved}
      onGardenChanged={handleGardenChanged}
    />
  );
}
