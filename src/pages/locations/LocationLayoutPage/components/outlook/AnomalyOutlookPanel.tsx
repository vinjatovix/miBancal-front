import { useMemo, type JSX } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { t } from '../../../../../i18n/core/t';
import { ErrorResponse } from '../../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../../shared/components/Loader/Loader';
import type { AnomalyOutlook } from '../../../../../types/Location/AnomalyOutlook';
import {
  buildEmergenceOutlookView,
  type EmergenceOutlookView
} from './emergenceOutlookView';
import EmergenceWindowList from './EmergenceWindowList';
import OutlookHeader from './OutlookHeader';
import OutlookUnavailable from './OutlookUnavailable';

import './anomalyOutlookPanel.css';

type AnomalyOutlookQuery = Pick<
  UseQueryResult<AnomalyOutlook>,
  'data' | 'error' | 'isError' | 'isFetching' | 'refetch'
>;

export interface AnomalyOutlookPanelProps {
  readonly query: AnomalyOutlookQuery;
}

function OutlookContent({
  view
}: {
  readonly view: EmergenceOutlookView;
}): JSX.Element {
  if (view.kind === 'unavailable') {
    return <OutlookUnavailable reason={view.reason} />;
  }
  return (
    <>
      <OutlookHeader
        asOf={view.asOf}
        southernHemisphere={view.southernHemisphere}
      />
      {view.total === 0 ? (
        <p className="anomaly-outlook-panel__empty">
          {t('anomalyOutlook.list.empty')}
        </p>
      ) : (
        <EmergenceWindowList
          asOf={view.asOf}
          prominent={view.prominent}
          quiet={view.quiet}
          unrated={view.unrated}
        />
      )}
    </>
  );
}

export default function AnomalyOutlookPanel({
  query
}: AnomalyOutlookPanelProps): JSX.Element {
  const { data, error, isError, isFetching, refetch } = query;
  const view = useMemo(
    () => (data ? buildEmergenceOutlookView(data) : null),
    [data]
  );
  const failed = isError && !isFetching;
  const retry = () => void refetch();

  if (view === null) {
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
      <OutlookContent view={view} />
    </div>
  );
}
