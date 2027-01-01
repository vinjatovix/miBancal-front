import { useId, useState, type JSX, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Checkbox from '../../../../shared/components/Checkbox/Checkbox';
import Modal from '../../../../shared/components/Modal/Modal';
import {
  MAX_DUPLICATION_COPIES,
  MIN_DUPLICATION_COPIES,
  type DuplicationRequest
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';

import './bedDuplicationDialog.css';

export interface BedDuplicationFormProps {
  readonly bedName: string;
  readonly isRunning: boolean;
  readonly hasLiveCrops: boolean;
  readonly errorMessage: string | null;
  readonly onConfirm: (request: DuplicationRequest) => void;
  readonly onClose: () => void;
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
  bedName,
  isRunning,
  hasLiveCrops,
  errorMessage,
  onConfirm,
  onClose
}: BedDuplicationFormProps): JSX.Element {
  const formId = useId();
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const [rawCopies, setRawCopies] = useState('1');
  const [cropsChoice, setCropsChoice] = useState<boolean | null>(null);
  const [sownToday, setSownToday] = useState(false);
  const copies = parseCopies(rawCopies);
  const copyCrops = hasLiveCrops && (cropsChoice ?? true);
  const canConfirm = copies !== null && !isRunning;

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (copies === null || isRunning) return;
    onConfirm({ copies, copyCrops, ...(sownToday && { sownToday }) });
  };

  const changeCropsChoice = (choice: boolean) => {
    setCropsChoice(choice);
    setSownToday(false);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={t('bed.duplicate.title', { name: bedName })}
      icon="content_copy"
      preventClose={isRunning}
      maxWidth="28rem"
      className="bed-duplication-dialog"
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={isRunning}>
            {t('bed.duplicate.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={formId}
            disabled={!canConfirm}
          >
            {t('bed.duplicate.confirm')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="bed-duplication-dialog__form"
        onSubmit={handleSubmit}
      >
        <div className="bed-duplication-dialog__field">
          <label htmlFor={fieldId}>{t('bed.duplicate.copies_label')}</label>
          <input
            id={fieldId}
            type="text"
            inputMode="numeric"
            className="bed-duplication-dialog__input"
            value={rawCopies}
            disabled={isRunning}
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

        <Checkbox
          label={t('bed.duplicate.copy_crops_label')}
          checked={copyCrops}
          indeterminate={false}
          disabled={!hasLiveCrops || isRunning}
          hint={
            hasLiveCrops ? undefined : t('bed.duplicate.copy_crops_unavailable')
          }
          onChange={changeCropsChoice}
        />

        {copyCrops && (
          <Checkbox
            label={t('bed.duplicate.sown_today_label')}
            checked={sownToday}
            indeterminate={false}
            disabled={isRunning}
            hint={t('bed.duplicate.sown_today_hint')}
            onChange={setSownToday}
          />
        )}

        {isRunning && (
          <p role="status" aria-live="polite">
            {t('bed.duplicate.running')}
          </p>
        )}

        {errorMessage && !isRunning && (
          <p role="alert" className="bed-duplication-dialog__error">
            {errorMessage}
          </p>
        )}
      </form>
    </Modal>
  );
}
