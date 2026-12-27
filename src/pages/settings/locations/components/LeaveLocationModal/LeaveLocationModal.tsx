import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/locationSharing';
import { ConfirmModal } from '../../../../../shared/components/Modal/ConfirmModal';
import { useToastActions } from '../../../../../shared/toast/useToast';
import type { Location } from '../../../../../types/Location/Location';
import { sharingFailureMessage } from '../../../../locationSharing/utils/sharingFailureMessage';
import { useLeaveLocation } from '../../hooks/useLeaveLocation';

interface LeaveLocationModalProps {
  readonly location: Location;
  readonly onClose: () => void;
}

export default function LeaveLocationModal({
  location: { id, name },
  onClose
}: LeaveLocationModalProps): JSX.Element {
  const leave = useLeaveLocation();
  const { showErrorToast, showSuccessToast } = useToastActions();

  const handleConfirm = () =>
    leave.mutate(id, {
      onSuccess: () =>
        showSuccessToast(t('locationSharing.leave.done', { name })),
      onError: (error) => showErrorToast(null, sharingFailureMessage(error)),
      onSettled: onClose
    });

  return (
    <ConfirmModal
      isOpen
      variant="warning"
      title={t('locationSharing.leave.title')}
      prompt={t('locationSharing.leave.prompt', { name })}
      confirmText={t('locationSharing.leave.action')}
      loadingText={t('locationSharing.leave.leaving')}
      isLoading={leave.isPending}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  );
}
