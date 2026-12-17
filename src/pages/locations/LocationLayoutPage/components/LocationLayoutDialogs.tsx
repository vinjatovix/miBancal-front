import type { JSX } from 'react';

import BedEditDrawer from '../../../../components/beds/BedEditDrawer/BedEditDrawer';
import DeleteBedModal from '../../../../components/beds/DeleteBedModal/DeleteBedModal';
import GreenhouseDialog from '../../../../components/beds/layout/GreenhouseDialog/GreenhouseDialog';
import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';
import { UnsavedChangesGuard } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { t } from '../../../../i18n/core/t';
import { isLocationViewChange } from '../hooks/locationTabNavigation';
import type { GreenhouseCreation } from '../hooks/useGreenhouseCreation';

export interface LocationLayoutDialogsProps {
  readonly selectedBedId: string | null;
  readonly selectedBedName: string;
  readonly isEditOpen: boolean;
  readonly isDeleteOpen: boolean;
  readonly isDeleting: boolean;
  readonly discardOpen: boolean;
  readonly hasPendingChanges: boolean;
  readonly pendingPrompt: string;
  readonly onDiscardPendingChanges: () => void;
  readonly onCloseEdit: () => void;
  readonly onCloseDelete: () => void;
  readonly onUpdated: () => void;
  readonly onConfirmDelete: () => void;
  readonly onConfirmDiscard: () => void;
  readonly onCancelDiscard: () => void;
  readonly greenhouseCreation: GreenhouseCreation;
}

export default function LocationLayoutDialogs({
  selectedBedId,
  selectedBedName,
  isEditOpen,
  isDeleteOpen,
  isDeleting,
  discardOpen,
  hasPendingChanges,
  pendingPrompt,
  onDiscardPendingChanges,
  onCloseEdit,
  onCloseDelete,
  onUpdated,
  onConfirmDelete,
  onConfirmDiscard,
  onCancelDiscard,
  greenhouseCreation
}: LocationLayoutDialogsProps): JSX.Element {
  return (
    <>
      <BedEditDrawer
        isOpen={isEditOpen}
        bedId={selectedBedId}
        onClose={onCloseEdit}
        onSaved={onUpdated}
      />

      <DeleteBedModal
        isOpen={isDeleteOpen}
        bedName={selectedBedName}
        isDeleting={isDeleting}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
      />

      <GreenhouseDialog
        isOpen={greenhouseCreation.isOpen}
        mode="create"
        error={greenhouseCreation.error}
        invalidFields={greenhouseCreation.invalidFields}
        submitting={greenhouseCreation.submitting}
        onSubmit={greenhouseCreation.submit}
        onClose={greenhouseCreation.close}
      />

      <CancelConfirmModal
        isOpen={discardOpen}
        onConfirm={onConfirmDiscard}
        onCancel={onCancelDiscard}
        title={t('bed.layout.discard_title')}
        prompt={t('bed.layout.discard_message')}
        confirmText={t('bed.layout.discard_confirm')}
        cancelText={t('bed.layout.discard_cancel')}
      />

      <UnsavedChangesGuard
        when={hasPendingChanges}
        prompt={pendingPrompt}
        onConfirm={onDiscardPendingChanges}
        shouldBlock={isLocationViewChange}
      />
    </>
  );
}
