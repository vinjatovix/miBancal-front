import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { RichMessage } from '../../../../../shared/components/RichMessage/RichMessage';
import type { EmergenceThresholdView } from './emergenceFlightView';
import { describeThresholdSituation } from './outlookTexts';

export interface EmergenceThresholdLineProps {
  readonly threshold: EmergenceThresholdView;
  readonly asOf: string;
  readonly windowApproximate: boolean;
}

export default function EmergenceThresholdLine({
  threshold,
  asOf,
  windowApproximate
}: EmergenceThresholdLineProps): JSX.Element {
  return (
    <li className="outlook-threshold">
      <span className="outlook-threshold__text">
        <RichMessage
          messageKey="anomalyOutlook.threshold.line"
          slots={{
            point: (
              <strong className="outlook-threshold__point">
                {t(`anomalyOutlook.threshold.points.${threshold.point}`)}
              </strong>
            ),
            phrase: describeThresholdSituation(threshold.situation, asOf)
          }}
        />
      </span>
      {threshold.approximate && !windowApproximate && (
        <span className="outlook-mark">
          {t('anomalyOutlook.card.approximate')}
        </span>
      )}
    </li>
  );
}
