import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

interface UnappliedDetailsDialogProps {
  readonly isOpen: boolean;
  readonly onApply: () => void;
  readonly onDiscard: () => void;
  readonly onClose: () => void;
}

export default function UnappliedDetailsDialog({
  isOpen,
  onApply,
  onDiscard,
  onClose
}: UnappliedDetailsDialogProps): JSX.Element {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('cropDetails.unapplied.title')}
      footer={
        <>
          <Button variant="secondary" onClick={onDiscard}>
            {t('cropDetails.unapplied.discard')}
          </Button>
          <Button variant="primary" onClick={onApply}>
            {t('cropDetails.unapplied.apply')}
          </Button>
        </>
      }
    >
      <p>{t('cropDetails.unapplied.message')}</p>
    </Modal>
  );
}
