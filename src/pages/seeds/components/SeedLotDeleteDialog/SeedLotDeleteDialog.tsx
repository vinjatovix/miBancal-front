import '../../../../i18n/messages/seeds';
import { t } from '../../../../i18n/core/t';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';
import type { SeedLot } from '../../../../types/SeedLot/SeedLot';

export interface SeedLotDeleteDialogProps {
  readonly isOpen: boolean;
  readonly lot: SeedLot | null;
  readonly isDeleting?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export default function SeedLotDeleteDialog({
  isOpen,
  lot,
  isDeleting = false,
  onConfirm,
  onCancel
}: SeedLotDeleteDialogProps) {
  if (!lot) return null;

  return (
    <ConfirmModal
      isOpen={isOpen}
      onConfirm={onConfirm}
      onCancel={onCancel}
      title={t('seeds.deleteDialog.title')}
      prompt={t('seeds.deleteDialog.description')}
      confirmText={t('seeds.deleteDialog.confirm')}
      cancelText={t('seeds.deleteDialog.cancel')}
      variant="danger"
      isLoading={isDeleting}
    />
  );
}
