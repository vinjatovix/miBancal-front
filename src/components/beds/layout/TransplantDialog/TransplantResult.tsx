import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import type { TransplantOutcome } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantSession';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

export interface TransplantResultProps {
  readonly outcome: TransplantOutcome;
  readonly onClose: () => void;
}

export default function TransplantResult({
  outcome,
  onClose
}: TransplantResultProps): JSX.Element {
  const location = outcome.locationName;
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={t('transplant.result.title')}
      className="transplant-dialog"
      footer={
        <div className="transplant-dialog__footer">
          <Button variant="secondary" onClick={onClose}>
            {t('transplant.result.close')}
          </Button>
          <Button
            variant="primary"
            to={`/locations/${outcome.locationId}/layout`}
            onClick={onClose}
          >
            {t('transplant.result.link', { location })}
          </Button>
        </div>
      }
    >
      <p className="transplant-dialog__result">
        {outcome.count === 1
          ? t('transplant.result.body_one', { bed: outcome.bedName, location })
          : t('transplant.result.body', {
              count: outcome.count,
              bed: outcome.bedName,
              location
            })}
      </p>
    </Modal>
  );
}
