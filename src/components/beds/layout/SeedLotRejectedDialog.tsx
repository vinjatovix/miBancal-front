import { useState, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';

import './seedLotRejectedDialog.css';

export interface SeedLotChoice {
  readonly id: string;
  readonly label: string;
  readonly expiry?: string;
}

export interface RejectedLotDialogItem {
  readonly lotId: string;
  readonly plantName: string;
  readonly availableLots: readonly SeedLotChoice[];
}

export interface SeedLotRejectedDialogProps {
  readonly isOpen: boolean;
  readonly items: readonly RejectedLotDialogItem[];
  readonly onConfirm: (
    replacements: ReadonlyMap<string, string | null>
  ) => void;
  readonly onCancel: () => void;
}

export default function SeedLotRejectedDialog({
  isOpen,
  items,
  onConfirm,
  onCancel
}: SeedLotRejectedDialogProps): JSX.Element | null {
  const [selections, setSelections] = useState<Record<string, string>>({});

  if (!isOpen || items.length === 0) return null;

  const handleSelectChange = (lotId: string, value: string) => {
    setSelections((prev) => ({ ...prev, [lotId]: value }));
  };

  const handleConfirm = () => {
    const map = new Map<string, string | null>();
    for (const item of items) {
      const selected = selections[item.lotId];
      map.set(item.lotId, selected || null);
    }
    onConfirm(map);
  };

  return (
    <ConfirmModal
      isOpen
      variant="warning"
      title={t('seeds.sowing.rejected_dialog_title')}
      warningText={t('seeds.sowing.rejected_dialog_description')}
      describedByWarning
      confirmText={t('seeds.sowing.rejected_dialog_submit')}
      cancelText={t('seeds.sowing.rejected_dialog_cancel')}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    >
      <div className="seed-lot-rejected-dialog__list">
        {items.map((item) => {
          const options: readonly SelectOption[] = [
            { value: '', label: t('seeds.sowing.lot_none') },
            ...item.availableLots.map(({ id, label }) => ({ value: id, label }))
          ];
          const selected = selections[item.lotId] ?? '';
          const expiry = item.availableLots.find(
            ({ id }) => id === selected
          )?.expiry;
          const expiryId = `rejected-lot-${item.lotId}-expiry`;

          return (
            <div key={item.lotId} className="seed-lot-rejected-dialog__field">
              <label
                htmlFor={`rejected-lot-${item.lotId}`}
                className="seed-lot-rejected-dialog__label"
              >
                {item.plantName}
              </label>
              <Select
                id={`rejected-lot-${item.lotId}`}
                selectSize="sm"
                value={selected}
                onChange={(e) => handleSelectChange(item.lotId, e.target.value)}
                options={options}
                aria-describedby={expiry ? expiryId : undefined}
              />
              {expiry && (
                <span
                  id={expiryId}
                  className="seed-lot-rejected-dialog__expiry"
                >
                  {expiry}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </ConfirmModal>
  );
}
