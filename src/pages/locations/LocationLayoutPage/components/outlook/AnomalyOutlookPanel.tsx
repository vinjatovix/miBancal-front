import { useMemo, type JSX } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorResponse } from '../../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../../shared/components/Loader/Loader';
import type { AnomalyOutlook } from '../../../../../types/Location/AnomalyOutlook';
import {
  buildEmergenceOutlookView,
  type EmergenceOutlookView
} from './emergenceOutlookView';
import EmergenceSection from './EmergenceSection';
import OutlookHeader from './OutlookHeader';
import OutlookUnavailable from './OutlookUnavailable';
import WeatherRiskSection from './WeatherRiskSection';
import {
  buildWeatherRiskSectionView,
  type WeatherRiskSectionView
} from './weatherRiskView';

import './anomalyOutlookPanel.css';

type AnomalyOutlookQuery = Pick<
  UseQueryResult<AnomalyOutlook>,
  'data' | 'error' | 'isError' | 'isFetching' | 'refetch'
>;

export interface AnomalyOutlookPanelProps {
  readonly query: AnomalyOutlookQuery;
}

interface OutlookViews {
  readonly emergence: EmergenceOutlookView;
  readonly weatherRisks: WeatherRiskSectionView | null;
}

function OutlookContent({
  views
}: {
  readonly views: OutlookViews;
}): JSX.Element {
  const { emergence, weatherRisks } = views;
  if (emergence.kind === 'unavailable') {
    return <OutlookUnavailable reason={emergence.reason} />;
  }
  return (
    <>
      <OutlookHeader
        asOf={emergence.asOf}
        southernHemisphere={emergence.southernHemisphere}
      />
      <EmergenceSection view={emergence} />
      {weatherRisks && <WeatherRiskSection view={weatherRisks} />}
    </>
  );
}

export default function AnomalyOutlookPanel({
  query
}: AnomalyOutlookPanelProps): JSX.Element {
  const { data, error, isError, isFetching, refetch } = query;
  const views = useMemo<OutlookViews | null>(
    () =>
      data
        ? {
            emergence: buildEmergenceOutlookView(data),
            weatherRisks: buildWeatherRiskSectionView(data)
          }
        : null,
    [data]
  );
  const failed = isError && !isFetching;
  const retry = () => void refetch();

  if (views === null) {
    return (
      <div className="anomaly-outlook-panel">
        {failed ? (
          <ErrorResponse error={error} onRetry={retry} />
        ) : (
          <Loader labelKey="anomalyOutlook.panel.loading" />
        )}
      </div>
    );
  }

  return (
    <div className="anomaly-outlook-panel">
      {failed && <ErrorResponse error={error} onRetry={retry} />}
      <OutlookContent views={views} />
    </div>
  );
}
