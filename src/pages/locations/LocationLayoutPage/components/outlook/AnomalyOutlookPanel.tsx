import { useMemo, type JSX } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorResponse } from '../../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../../shared/components/Loader/Loader';
import type {
  AnomalyOutlook,
  AnomalyOutlookAvailable
} from '../../../../../types/Location/AnomalyOutlook';
import type { LocationBedInfo } from '../../hooks/useLocationBedsLookup';
import {
  useOutlookFilters,
  type ThreatenedCropsFilterState,
  type UseOutlookFiltersResult
} from '../../hooks/useOutlookFilters';
import CropsWithoutAnomalySection from './CropsWithoutAnomalySection';
import {
  buildEmergenceOutlookView,
  type EmergenceOutlookView
} from './emergenceOutlookView';
import EmergenceSection from './EmergenceSection';
import OutlookFilterBar from './OutlookFilterBar';
import OutlookHeader from './OutlookHeader';
import OutlookIndoorBedNotice from './OutlookIndoorBedNotice';
import OutlookScopeEmptyState from './OutlookScopeEmptyState';
import {
  collectBedsWithCrops,
  filterThreatGroups,
  resolveCropsScopeState,
  type BedWithCrops
} from './outlookScopeView';
import OutlookUnavailable from './OutlookUnavailable';
import {
  buildCropsWithoutAnomalyView,
  type OutlookCropContext,
  type PlantLookupInfo
} from './threatenedCropsView';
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

type AvailableEmergenceView = Extract<
  EmergenceOutlookView,
  { readonly kind: 'available' }
>;

export interface AnomalyOutlookPanelProps {
  readonly query: AnomalyOutlookQuery;
  readonly beds?: readonly LocationBedInfo[];
  readonly plantsById?: ReadonlyMap<string, PlantLookupInfo>;
  readonly layoutBeds?: readonly BedWithCrops[];
}

interface CropContext {
  readonly filters: ThreatenedCropsFilterState;
  readonly bedsById: ReadonlyMap<string, LocationBedInfo>;
  readonly plantsById: ReadonlyMap<string, PlantLookupInfo>;
}

interface AvailableOutlookProps extends CropContext {
  readonly outlook: AnomalyOutlookAvailable;
  readonly emergence: AvailableEmergenceView;
  readonly weatherRisks: WeatherRiskSectionView | null;
  readonly layoutBeds: readonly BedWithCrops[];
}

interface OutlookThreatsProps extends CropContext {
  readonly emergence: AvailableEmergenceView;
  readonly weatherRisks: WeatherRiskSectionView | null;
}

const NO_BEDS: readonly LocationBedInfo[] = [];
const NO_LAYOUT_BEDS: readonly BedWithCrops[] = [];
const NO_PLANTS: ReadonlyMap<string, PlantLookupInfo> = new Map();

function OutlookThreats({
  emergence,
  weatherRisks,
  filters,
  bedsById,
  plantsById
}: OutlookThreatsProps): JSX.Element {
  const cropContext: OutlookCropContext = {
    bedsById,
    plantsById,
    scope: filters.scope,
    filterBedId: filters.bedId
  };
  return (
    <>
      <EmergenceSection view={emergence} cropContext={cropContext} />
      {weatherRisks && (
        <WeatherRiskSection view={weatherRisks} cropContext={cropContext} />
      )}
    </>
  );
}

function OutlookBody(props: AvailableOutlookProps): JSX.Element {
  const { outlook, layoutBeds, filters } = props;
  const emergence = useMemo(
    () => ({
      ...props.emergence,
      ...filterThreatGroups(props.emergence, filters.scope, filters.bedId)
    }),
    [props.emergence, filters.scope, filters.bedId]
  );
  const weatherRisks = useMemo(
    () =>
      props.weatherRisks && {
        ...props.weatherRisks,
        ...filterThreatGroups(props.weatherRisks, filters.scope, filters.bedId)
      },
    [props.weatherRisks, filters.scope, filters.bedId]
  );
  const state = resolveCropsScopeState({
    bedsWithCrops: collectBedsWithCrops(outlook, layoutBeds),
    bedId: filters.bedId,
    threatCount: emergence.total + (weatherRisks?.total ?? 0)
  });

  if (filters.isIndoorScope) {
    return <OutlookIndoorBedNotice isFilterActive={filters.bedId !== null} />;
  }
  if (filters.scope === 'crops' && state !== 'threats') {
    return <OutlookScopeEmptyState state={state} />;
  }
  return (
    <OutlookThreats
      emergence={emergence}
      weatherRisks={weatherRisks}
      filters={filters}
      bedsById={props.bedsById}
      plantsById={props.plantsById}
    />
  );
}

function AvailableOutlook({
  onScopeChange,
  onBedChange,
  ...props
}: AvailableOutlookProps & {
  readonly onScopeChange: UseOutlookFiltersResult['setScope'];
  readonly onBedChange: UseOutlookFiltersResult['setBedId'];
}): JSX.Element {
  const { outlook, filters, bedsById, plantsById } = props;
  const cropsWithoutAnomaly = useMemo(
    () =>
      buildCropsWithoutAnomalyView(
        outlook.cropsWithoutAnomalyList,
        bedsById,
        plantsById,
        filters.bedId
      ),
    [outlook.cropsWithoutAnomalyList, bedsById, plantsById, filters.bedId]
  );

  return (
    <>
      <OutlookHeader
        asOf={props.emergence.asOf}
        southernHemisphere={props.emergence.southernHemisphere}
      />
      <OutlookFilterBar
        scope={filters.scope}
        onScopeChange={onScopeChange}
        bedId={filters.bedId}
        availableBeds={filters.availableBeds}
        onBedChange={onBedChange}
      />
      <OutlookBody {...props} />
      {cropsWithoutAnomaly && (
        <CropsWithoutAnomalySection view={cropsWithoutAnomaly} />
      )}
    </>
  );
}

export default function AnomalyOutlookPanel({
  query,
  beds = NO_BEDS,
  plantsById = NO_PLANTS,
  layoutBeds = NO_LAYOUT_BEDS
}: AnomalyOutlookPanelProps): JSX.Element {
  const { data, error, isError, isFetching, refetch } = query;
  const { filterState, setScope, setBedId } = useOutlookFilters(beds);
  const bedsById = useMemo(
    () => new Map(beds.map((bed) => [bed.id, bed])),
    [beds]
  );
  const emergence = useMemo(
    () => (data ? buildEmergenceOutlookView(data) : null),
    [data]
  );
  const weatherRisks = useMemo(
    () => (data ? buildWeatherRiskSectionView(data) : null),
    [data]
  );
  const failed = isError && !isFetching;
  const retry = () => void refetch();

  if (!data || !emergence) {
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
      {emergence.kind === 'unavailable' ? (
        <OutlookUnavailable reason={emergence.reason} />
      ) : (
        data.status === 'available' && (
          <AvailableOutlook
            outlook={data}
            emergence={emergence}
            weatherRisks={weatherRisks}
            filters={filterState}
            bedsById={bedsById}
            plantsById={plantsById}
            layoutBeds={layoutBeds}
            onScopeChange={setScope}
            onBedChange={setBedId}
          />
        )
      )}
    </div>
  );
}
