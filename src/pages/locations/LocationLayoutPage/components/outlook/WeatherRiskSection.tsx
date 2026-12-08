import { useId, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { OutlookCropContext } from './threatenedCropsView';
import WeatherRiskLegend from './WeatherRiskLegend';
import WeatherRiskList from './WeatherRiskList';
import type { WeatherRiskSectionView } from './weatherRiskView';

import './weatherRiskSection.css';

export interface WeatherRiskSectionProps {
  readonly view: WeatherRiskSectionView;
  readonly cropContext?: OutlookCropContext;
}

function WeatherRiskNotes({
  view
}: {
  readonly view: WeatherRiskSectionView;
}): JSX.Element {
  return (
    <div className="weather-risk-section__notes">
      <p className="weather-risk-section__note">
        {t('anomalyOutlook.weatherRisks.section.reminder')}
      </p>
      {view.anyApproximate && (
        <p className="weather-risk-section__note">
          {t('anomalyOutlook.weatherRisks.section.approximateNote')}
          {view.southernHemisphere &&
            ` ${t('anomalyOutlook.weatherRisks.section.southernNote')}`}
        </p>
      )}
      {view.anySeasonOnly && (
        <p className="weather-risk-section__note">
          {t('anomalyOutlook.weatherRisks.section.seasonOnlyNote')}
        </p>
      )}
    </div>
  );
}

export default function WeatherRiskSection({
  view,
  cropContext
}: WeatherRiskSectionProps): JSX.Element {
  const titleId = useId();

  return (
    <section
      className="outlook-section weather-risk-section"
      aria-labelledby={titleId}
    >
      <h3 id={titleId} className="outlook-section__title">
        {t('anomalyOutlook.sections.weatherRisks.title')}
      </h3>
      <WeatherRiskNotes view={view} />
      {view.total === 0 ? (
        <p className="anomaly-outlook-panel__empty">
          {t('anomalyOutlook.weatherRisks.section.empty')}
        </p>
      ) : (
        <>
          <WeatherRiskLegend anyWithCriteria={view.anyWithCriteria} />
          <WeatherRiskList
            asOf={view.asOf}
            prominent={view.prominent}
            quiet={view.quiet}
            unrated={view.unrated}
            cropContext={cropContext}
          />
        </>
      )}
    </section>
  );
}
