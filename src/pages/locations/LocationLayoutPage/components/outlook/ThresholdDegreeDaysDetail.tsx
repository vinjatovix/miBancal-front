import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { formatDecimal } from '../../../../../shared/utils/formatDecimal';
import { keyedByContent } from '../../../../../shared/utils/keyedByContent';
import type { EmergenceFlightView } from './emergenceFlightView';
import OutlookDisclosure from './OutlookDisclosure';
import { describeGeneration } from './outlookTexts';

export interface ThresholdDegreeDaysDetailProps {
  readonly flights: readonly EmergenceFlightView[];
}

function FlightDegreeDays({
  flight
}: {
  readonly flight: EmergenceFlightView;
}): JSX.Element {
  return (
    <div className="outlook-detail__flight">
      <p className="outlook-detail__flight-title">
        {describeGeneration(flight.generation)}
      </p>
      <dl className="outlook-detail__list">
        {keyedByContent(flight.thresholds).map(({ key, item: threshold }) => (
          <div key={key} className="outlook-detail__row">
            <dt>{t(`anomalyOutlook.threshold.points.${threshold.point}`)}</dt>
            <dd>
              {t('anomalyOutlook.detail.value', {
                value: formatDecimal(threshold.degreeDays)
              })}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ThresholdDegreeDaysDetail({
  flights
}: ThresholdDegreeDaysDetailProps): JSX.Element {
  return (
    <OutlookDisclosure label={t('anomalyOutlook.detail.toggle')}>
      <div className="outlook-detail">
        {keyedByContent(flights).map(({ key, item }) => (
          <FlightDegreeDays key={key} flight={item} />
        ))}
      </div>
    </OutlookDisclosure>
  );
}
