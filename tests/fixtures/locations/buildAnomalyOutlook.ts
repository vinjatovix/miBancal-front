import {
  buildEmergenceOutlookView,
  type EmergenceWindowView
} from '../../../src/pages/locations/LocationLayoutPage/components/outlook/emergenceOutlookView';
import type {
  AnomalyOutlookAvailable,
  AnomalyOutlookUnavailable,
  EmergenceFlightOutlook,
  EmergenceNoDateReason,
  EmergenceThresholdExpected,
  EmergenceThresholdOutlook,
  EmergenceThresholdReached,
  EmergenceWindow,
  OutlookRemedy,
  ProjectionTypicalRangeBounded,
  ProjectionTypicalRangeOpen
} from '../../../src/types/Location/AnomalyOutlook';

type ThresholdOverrides = Partial<
  Pick<EmergenceThresholdExpected, 'point' | 'degreeDays' | 'approximate'>
>;

export function buildOutlookRemedy(
  overrides: Partial<OutlookRemedy> = {}
): OutlookRemedy {
  return {
    slug: 'jabon-potasico',
    name: 'Jabón potásico',
    purposes: ['preventive'],
    ...overrides
  };
}

export function buildThresholdReached(
  overrides: Partial<EmergenceThresholdReached> = {}
): EmergenceThresholdReached {
  return {
    point: 'start',
    degreeDays: 120,
    approximate: false,
    state: 'reached',
    reachedAt: '2026-12-03',
    ...overrides
  };
}

export function buildThresholdForecast(
  overrides: ThresholdOverrides & { readonly expectedAt?: string } = {}
): EmergenceThresholdExpected {
  const { expectedAt = '2026-12-11', ...base } = overrides;
  return {
    point: 'peak',
    degreeDays: 250.5,
    approximate: false,
    ...base,
    state: 'expected',
    projection: { kind: 'forecast', expectedAt }
  };
}

export function buildThresholdTypicalRange(
  overrides: ThresholdOverrides &
    Partial<Omit<ProjectionTypicalRangeBounded, 'kind'>> = {}
): EmergenceThresholdExpected {
  const {
    earliestAt = '2027-01-10',
    latestAt = '2027-01-24',
    ...base
  } = overrides;
  return {
    point: 'end',
    degreeDays: 400,
    approximate: false,
    ...base,
    state: 'expected',
    projection: { kind: 'typicalRange', earliestAt, latestAt }
  };
}

export function buildThresholdTypicalRangeOpen(
  overrides: ThresholdOverrides &
    Partial<Omit<ProjectionTypicalRangeOpen, 'kind'>> = {}
): EmergenceThresholdExpected {
  const {
    earliestAt = '2027-02-01',
    latestAfter = '2027-12-05',
    ...base
  } = overrides;
  return {
    point: 'end',
    degreeDays: 400,
    approximate: false,
    ...base,
    state: 'expected',
    projection: { kind: 'typicalRange', earliestAt, latestAfter }
  };
}

export function buildThresholdNoDate(
  reason: EmergenceNoDateReason,
  overrides: ThresholdOverrides = {}
): EmergenceThresholdExpected {
  return {
    point: 'end',
    degreeDays: 400,
    approximate: false,
    ...overrides,
    state: 'expected',
    projection: { kind: 'unavailable', reason }
  };
}

export function buildEmergenceFlight(
  overrides: Partial<EmergenceFlightOutlook> = {}
): EmergenceFlightOutlook {
  return {
    generation: 1,
    state: 'underway',
    thresholds: [buildThresholdReached(), buildThresholdForecast()],
    ...overrides
  };
}

export function singleFlight(
  thresholds: readonly EmergenceThresholdOutlook[]
): readonly EmergenceFlightOutlook[] {
  return [buildEmergenceFlight({ thresholds })];
}

export function buildEmergenceWindow(
  overrides: Partial<EmergenceWindow> = {}
): EmergenceWindow {
  return {
    slug: 'pulgon-verde',
    name: 'Pulgón verde',
    scientificName: 'Myzus persicae',
    countFrom: '2026-01-01',
    started: true,
    accumulatedDegreeDays: 187.4,
    daysWithoutWeather: 0,
    approximate: false,
    flights: [buildEmergenceFlight()],
    affectedCrops: [],
    remedies: [buildOutlookRemedy()],
    attention: 'now',
    ...overrides
  };
}

export function buildAnomalyOutlook(
  overrides: Partial<AnomalyOutlookAvailable> = {}
): AnomalyOutlookAvailable {
  return {
    status: 'available',
    asOf: '2026-12-06',
    hemisphere: 'north',
    emergenceWindows: [buildEmergenceWindow()],
    favourableConditions: [],
    cropsWithoutAnomalyList: [],
    ...overrides
  };
}

export function buildUnavailableAnomalyOutlook(
  overrides: Partial<AnomalyOutlookUnavailable> = {}
): AnomalyOutlookUnavailable {
  return {
    status: 'unavailable',
    reason: 'noSiteCoordinates',
    ...overrides
  };
}

export function unknownValue<T extends string>(value: string): T {
  return value as T;
}

export function buildThresholdTypicalRangeWithoutEnd(): EmergenceThresholdExpected {
  const threshold = buildThresholdTypicalRange();
  Reflect.deleteProperty(threshold.projection, 'latestAt');
  return threshold;
}

export function buildEmergenceWindowView(
  overrides: Partial<EmergenceWindow> = {}
): EmergenceWindowView {
  const view = buildEmergenceOutlookView(
    buildAnomalyOutlook({ emergenceWindows: [buildEmergenceWindow(overrides)] })
  );
  if (view.kind !== 'available') throw new Error('Expected available view');
  const [window] = [...view.prominent, ...view.quiet, ...view.unrated];
  return window;
}
