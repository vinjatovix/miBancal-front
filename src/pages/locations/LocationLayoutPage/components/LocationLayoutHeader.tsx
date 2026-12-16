import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import AddGreenhouseButton, {
  type AddGreenhouseButtonProps
} from './AddGreenhouseButton';

export interface LocationLayoutHeaderProps {
  readonly locationName: string;
  readonly showNewBedButton: boolean;
  readonly onCreateBed: () => void;
  readonly addGreenhouse?: AddGreenhouseButtonProps;
}

export default function LocationLayoutHeader({
  locationName,
  showNewBedButton,
  onCreateBed,
  addGreenhouse
}: LocationLayoutHeaderProps): JSX.Element {
  return (
    <header className="location-layout-page__header">
      <div className="location-layout-page__heading">
        <h1 className="location-layout-page__title">
          {t('bed.layout.title', { name: locationName })}
        </h1>
        <p className="location-layout-page__subtitle">
          {t('bed.layout.subtitle')}
        </p>
      </div>
      <div className="location-layout-page__header-actions">
        {addGreenhouse && <AddGreenhouseButton {...addGreenhouse} />}
        {showNewBedButton && (
          <Button variant="primary" onClick={onCreateBed}>
            {t('bed.layout.new_bed')}
          </Button>
        )}
      </div>
    </header>
  );
}
