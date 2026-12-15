import { useId, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import OutlookCropLabel from './OutlookCropLabel';
import type { CropsWithoutAnomalyView } from './threatenedCropsView';
import './outlookAffectedCropsSection.css';
import './cropsWithoutAnomalySection.css';

export interface CropsWithoutAnomalySectionProps {
  readonly view: CropsWithoutAnomalyView;
}

export default function CropsWithoutAnomalySection({
  view
}: CropsWithoutAnomalySectionProps): JSX.Element | null {
  const titleId = useId();

  if (view.totalCrops === 0 || view.groups.length === 0) {
    return null;
  }

  return (
    <section
      className="outlook-section outlook-crops-without-anomaly"
      aria-labelledby={titleId}
    >
      <header className="outlook-crops-without-anomaly__header">
        <h3 id={titleId} className="outlook-section__title">
          {t('anomalyOutlook.cropsWithoutAnomaly.title')}
        </h3>
        <p className="outlook-crops-without-anomaly__warning">
          {t('anomalyOutlook.cropsWithoutAnomaly.warning')}
        </p>
      </header>
      <ul
        className="outlook-affected-crops__beds"
        aria-label={t('anomalyOutlook.cropsWithoutAnomaly.title')}
      >
        {view.groups.map((group) => (
          <li key={group.bedId} className="outlook-affected-crops__bed-item">
            <span className="outlook-affected-crops__bed-name">
              {group.bedName}
            </span>
            <ul className="outlook-affected-crops__crops">
              {group.crops.map((crop) => (
                <li
                  key={crop.plantId}
                  className="outlook-affected-crops__crop-item"
                >
                  <OutlookCropLabel crop={crop} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
