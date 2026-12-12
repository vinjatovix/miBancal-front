import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import type { DuplicationResult } from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import { summarizeDuplication } from '../../../../shared/utils/bedDuplication/duplicationSummary';

export interface BedDuplicationSummaryProps {
  readonly result: DuplicationResult;
  readonly onClose: () => void;
}

export default function BedDuplicationSummary({
  result,
  onClose
}: BedDuplicationSummaryProps): JSX.Element {
  const figures = summarizeDuplication(result);
  const outsideNames = result.created
    .filter((bed) => bed.placed && bed.outsideFrame)
    .map((bed) => bed.name);

  return (
    <div className="bed-duplication-dialog__summary">
      <p role="status">
        {t('bed.duplicate.summary_created', {
          created: result.created.length,
          requested: result.requested
        })}
      </p>

      {result.layoutError === 'concurrency' && (
        <p>{t('bed.duplicate.summary_concurrency')}</p>
      )}
      {result.layoutError === 'other' && (
        <p>{t('bed.duplicate.summary_layout_error')}</p>
      )}
      {figures.unplacedNames.length > 0 && (
        <p>
          {t('bed.duplicate.summary_unplaced', {
            names: figures.unplacedNames.join(', ')
          })}
        </p>
      )}
      {figures.withoutCropsNames.length > 0 && (
        <p>
          {t('bed.duplicate.summary_without_crops', {
            names: figures.withoutCropsNames.join(', ')
          })}
        </p>
      )}
      {outsideNames.length > 0 && (
        <p>
          {t('bed.duplicate.summary_outside', {
            names: outsideNames.join(', ')
          })}
        </p>
      )}

      <div className="bed-duplication-dialog__actions">
        <Button variant="primary" onClick={onClose}>
          {t('bed.duplicate.summary_close')}
        </Button>
      </div>
    </div>
  );
}
