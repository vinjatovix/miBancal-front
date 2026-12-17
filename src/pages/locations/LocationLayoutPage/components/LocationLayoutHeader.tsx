import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';

export interface LocationLayoutHeaderProps {
  readonly locationName: string;
}

export default function LocationLayoutHeader({
  locationName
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
    </header>
  );
}
