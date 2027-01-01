import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import { newCropSummary } from '../hooks/newCropSummary';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import NewCropFields from './NewCropFields';
import './newCropFold.css';

interface NewCropFoldProps {
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    'sowingDay' | 'origin' | 'fold' | 'interaction'
  >;
}

export default function NewCropFold({
  placement
}: NewCropFoldProps): JSX.Element {
  const { sowingDay, origin, fold } = placement;
  const fieldsId = useId();
  const reasonId = useId();
  const missingDay = sowingDay.isMissing
    ? t('cropDetails.sowingDay.required')
    : undefined;
  const reason = fold.isOpen ? undefined : (missingDay ?? origin.blockReason);

  return (
    <>
      <div className="new-crop-fold">
        <span className="new-crop-fold__summary">
          {newCropSummary(sowingDay, origin.control.value)}
        </span>
        <LockableActionButton
          size="sm"
          className="new-crop-fold__toggle"
          aria-expanded={fold.isOpen}
          aria-controls={fieldsId}
          aria-describedby={reason ? reasonId : undefined}
          onClick={fold.toggle}
        >
          {fold.isOpen ? (
            t('cropDetails.fold.done')
          ) : (
            <>
              {t('cropDetails.fold.change')}{' '}
              <span className="sr-only">
                {t('cropDetails.fold.change_what')}
              </span>
            </>
          )}
        </LockableActionButton>
        {reason && (
          <p id={reasonId} className="new-crop-fold__reason">
            {reason}
          </p>
        )}
      </div>
      <div
        id={fieldsId}
        className="new-crop-fold__fields"
        hidden={!fold.isOpen}
      >
        <NewCropFields placement={placement} />
      </div>
    </>
  );
}
