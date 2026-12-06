import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { keyedByContent } from '../../../../../shared/utils/keyedByContent';
import type { EmergenceWindowView } from './emergenceOutlookView';
import EmergenceFlightItem from './EmergenceFlightItem';

export interface EmergenceFlightListProps {
  readonly window: EmergenceWindowView;
  readonly asOf: string;
}

export default function EmergenceFlightList({
  window,
  asOf
}: EmergenceFlightListProps): JSX.Element {
  return (
    <ol
      className="outlook-flights"
      aria-label={t('anomalyOutlook.flights.label', { name: window.name })}
    >
      {keyedByContent(window.flights).map(({ key, item }) => (
        <EmergenceFlightItem
          key={key}
          flight={item}
          asOf={asOf}
          windowApproximate={window.approximate}
        />
      ))}
    </ol>
  );
}
