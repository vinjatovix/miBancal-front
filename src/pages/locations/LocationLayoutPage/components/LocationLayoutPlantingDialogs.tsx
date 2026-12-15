import type { JSX } from 'react';

import CropAssociationInspectionModal from '../../../../components/beds/associations/CropAssociationInspectionModal';
import CropRelationsModal from '../../../../components/beds/associations/CropRelationsModal';
import { t } from '../../../../i18n/core/t';
import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';
import { UnsavedChangesGuard } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import type { useCropAssociationInspection } from '../hooks/useCropAssociationInspection';
import type { useLayoutModeTransitions } from '../hooks/useLayoutModeTransitions';

export interface LocationLayoutPlantingDialogsProps {
  readonly hasUnsavedPlanting: boolean;
  readonly transitions: ReturnType<typeof useLayoutModeTransitions>;
  readonly associations: ReturnType<typeof useCropAssociationInspection>;
}

export default function LocationLayoutPlantingDialogs({
  hasUnsavedPlanting,
  transitions,
  associations
}: LocationLayoutPlantingDialogsProps): JSX.Element {
  return (
    <>
      <UnsavedChangesGuard
        when={hasUnsavedPlanting}
        prompt={t('bed.placement.unsaved_message')}
      />

      <CancelConfirmModal
        isOpen={transitions.isLeavePlantingOpen}
        title={t('bed.placement.discard_title')}
        prompt={t('bed.placement.discard_message')}
        confirmText={t('bed.placement.discard_confirm')}
        cancelText={t('bed.placement.unsaved_cancel')}
        onConfirm={transitions.confirmLeavePlanting}
        onCancel={transitions.cancelLeavePlanting}
      />

      <CancelConfirmModal
        isOpen={transitions.isDiscardPlantingOpen}
        title={t('bed.placement.discard_title')}
        prompt={t('bed.placement.discard_message')}
        confirmText={t('bed.placement.discard_confirm')}
        cancelText={t('bed.placement.discard_cancel')}
        onConfirm={transitions.confirmDiscardPlanting}
        onCancel={transitions.cancelDiscardPlanting}
      />

      <CropAssociationInspectionModal
        link={associations.inspectedLink}
        isOpen={associations.inspectedLink !== null}
        onClose={() => associations.setInspectedLink(null)}
      />

      <CropRelationsModal
        isOpen={associations.inspectedCropId !== null}
        focusCropId={associations.inspectedCropId}
        focusCropName={associations.inspectedCropName}
        links={associations.inspectedCropLinks}
        onClose={() => associations.setInspectedCropId(null)}
      />
    </>
  );
}
