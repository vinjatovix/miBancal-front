import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';

export interface GreenhouseDeleteDialogProps {
  readonly isOpen: boolean;
  readonly name: string;
  readonly bedCount: number;
  readonly isDeleting: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

function bedsNotice(count: number): string | null {
  if (count === 0) return null;
  return count === 1
    ? t('bed.layout.greenhouse.delete.beds_one')
    : t('bed.layout.greenhouse.delete.beds_other', { count: String(count) });
}

export default function GreenhouseDeleteDialog({
  isOpen,
  name,
  bedCount,
  isDeleting,
  onConfirm,
  onCancel
}: GreenhouseDeleteDialogProps): JSX.Element {
  const notice = bedsNotice(bedCount);
  const question = t('bed.layout.greenhouse.delete.prompt', { name });

  return (
    <ConfirmModal
      isOpen={isOpen}
      variant="danger"
      role="alertdialog"
      title={t('bed.layout.greenhouse.delete.title')}
      prompt={notice ? `${question} ${notice}` : question}
      confirmText={t('bed.layout.greenhouse.delete.confirm')}
      cancelText={t('bed.layout.greenhouse.delete.cancel')}
      loadingText={t('bed.layout.greenhouse.delete.deleting')}
      isLoading={isDeleting}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
