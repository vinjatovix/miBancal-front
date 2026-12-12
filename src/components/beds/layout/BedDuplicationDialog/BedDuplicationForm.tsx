import { useId, useState, type JSX, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import {
  MAX_DUPLICATION_COPIES,
  MIN_DUPLICATION_COPIES,
  type DuplicationRequest
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';

export interface BedDuplicationFormProps {
  readonly isLoading: boolean;
  readonly hasLiveCrops: boolean;
  readonly onConfirm: (request: DuplicationRequest) => void;
  readonly onCancel: () => void;
}

const INTEGER_PATTERN = /^\d+$/;

function parseCopies(value: string): number | null {
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) return null;
  const copies = Number(trimmed);
  return copies >= MIN_DUPLICATION_COPIES && copies <= MAX_DUPLICATION_COPIES
    ? copies
    : null;
}

export default function BedDuplicationForm({
  isLoading,
  hasLiveCrops,
  onConfirm,
  onCancel
}: BedDuplicationFormProps): JSX.Element {
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const [rawCopies, setRawCopies] = useState('1');
  const [cropsChoice, setCropsChoice] = useState<boolean | null>(null);
  const copies = parseCopies(rawCopies);
  const copyCrops = hasLiveCrops && (cropsChoice ?? true);
  const canConfirm = copies !== null && !isLoading;

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (copies === null || isLoading) return;
    onConfirm({ copies, copyCrops });
  };

  return (
    <form className="bed-duplication-dialog__form" onSubmit={handleSubmit}>
      {isLoading && <p role="status">{t('bed.duplicate.loading')}</p>}

      <div className="bed-duplication-dialog__field">
        <label htmlFor={fieldId}>{t('bed.duplicate.copies_label')}</label>
        <input
          id={fieldId}
          type="text"
          inputMode="numeric"
          className="bed-duplication-dialog__input"
          value={rawCopies}
          onChange={(event) => setRawCopies(event.target.value)}
          aria-invalid={copies === null}
          aria-describedby={copies === null ? errorId : undefined}
        />
        {copies === null ? (
          <p
            id={errorId}
            className="bed-duplication-dialog__error"
            role="alert"
          >
            {t('bed.duplicate.copies_error')}
          </p>
        ) : (
          <p className="bed-duplication-dialog__hint">
            {t('bed.duplicate.copies_hint')}
          </p>
        )}
      </div>

      <div className="bed-duplication-dialog__field">
        <label className="bed-duplication-dialog__check">
          <input
            type="checkbox"
            checked={copyCrops}
            disabled={!hasLiveCrops || isLoading}
            onChange={(event) => setCropsChoice(event.target.checked)}
          />
          <span>{t('bed.duplicate.copy_crops_label')}</span>
        </label>
        {!hasLiveCrops && !isLoading && (
          <p className="bed-duplication-dialog__hint">
            {t('bed.duplicate.copy_crops_unavailable')}
          </p>
        )}
      </div>

      <div className="bed-duplication-dialog__actions">
        <Button variant="neutral" onClick={onCancel}>
          {t('bed.duplicate.cancel')}
        </Button>
        <Button variant="primary" type="submit" disabled={!canConfirm}>
          {t('bed.duplicate.confirm')}
        </Button>
      </div>
    </form>
  );
}
