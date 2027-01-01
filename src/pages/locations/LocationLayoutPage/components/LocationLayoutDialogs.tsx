import type { JSX, ReactNode } from 'react';

import BedEditDrawer from '../../../../components/beds/BedEditDrawer/BedEditDrawer';
import DeleteBedModal from '../../../../components/beds/DeleteBedModal/DeleteBedModal';
import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';
import {
  UnsavedChangesGuard,
  type BlockedNavigation
} from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { t } from '../../../../i18n/core/t';
import type { LayoutLeaveGuard } from '../hooks/useLayoutLeaveGuard';
import type { GreenhouseManagement } from '../hooks/useGreenhouseManagement';
import GreenhouseManagementDialogs from './GreenhouseManagementDialogs';
import PendingLeavePrompt from './PendingLeavePrompt';

export interface LocationLayoutDialogsProps {
  readonly selectedBedId: string | null;
  readonly selectedBedName: string;
  readonly isEditOpen: boolean;
  readonly isDeleteOpen: boolean;
  readonly isDeleting: boolean;
  readonly discardOpen: boolean;
  readonly leaveGuard: LayoutLeaveGuard;
  readonly pendingPrompt: string;
  readonly renderLeavePrompt?: (navigation: BlockedNavigation) => ReactNode;
  readonly onDiscardPendingChanges: () => void;
  readonly onCloseEdit: () => void;
  readonly onCloseDelete: () => void;
  readonly onUpdated: () => void;
  readonly onConfirmDelete: () => void;
  readonly onConfirmDiscard: () => void;
  readonly onCancelDiscard: () => void;
  readonly greenhouseManagement: GreenhouseManagement;
}

export default function LocationLayoutDialogs({
  selectedBedId,
  selectedBedName,
  isEditOpen,
  isDeleteOpen,
  isDeleting,
  discardOpen,
  leaveGuard,
  pendingPrompt,
  renderLeavePrompt,
  onDiscardPendingChanges,
  onCloseEdit,
  onCloseDelete,
  onUpdated,
  onConfirmDelete,
  onConfirmDiscard,
  onCancelDiscard,
  greenhouseManagement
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

      <GreenhouseManagementDialogs management={greenhouseManagement} />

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
        when={leaveGuard.when}
        prompt={pendingPrompt}
        shouldBlock={leaveGuard.shouldBlock}
        renderPrompt={
          renderLeavePrompt ??
          (({ proceed, reset }) => (
            <PendingLeavePrompt
              prompt={pendingPrompt}
              isNothingLeft={leaveGuard.isNothingLeft}
              onDiscard={onDiscardPendingChanges}
              proceed={proceed}
              reset={reset}
            />
          ))
        }
        onAskingChange={leaveGuard.onAskingChange}
      />
    </>
  );
}
