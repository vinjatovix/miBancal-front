import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';

export interface LocationLayoutHeaderProps {
  readonly locationName: string;
}

export default function LocationLayoutHeader({
  locationName
}: LocationLayoutHeaderProps): JSX.Element {
  return (
    <h1 className="sr-only">{t('bed.layout.title', { name: locationName })}</h1>
  );
}
