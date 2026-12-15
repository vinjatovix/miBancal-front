import {
  buildEmergenceOutlookView,
  type EmergenceWindowView
} from '../../../src/pages/locations/LocationLayoutPage/components/outlook/emergenceOutlookView';
import {
  buildWeatherRiskSectionView,
  type WeatherRiskEntryView
} from '../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';
import type {
  AnomalyOutlookAvailable,
  AnomalyOutlookUnavailable,
  EmergenceFlightOutlook,
  EmergenceNoDateReason,
  EmergenceThresholdExpected,
  EmergenceThresholdOutlook,
  EmergenceThresholdReached,
  EmergenceWindow,
  InfectionEvent,
  OutlookCrop,
  OutlookRemedy,
  ProjectionTypicalRangeBounded,
  ProjectionTypicalRangeOpen,
  WeatherRiskDay,
  WeatherRiskEntry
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

export function buildOutlookCrop(
  overrides: Partial<OutlookCrop> = {}
): OutlookCrop {
  return {
    plantInstanceId: '11111111-1111-4111-8111-111111111111',
    bedId: '22222222-2222-4222-8222-222222222222',
    plantId: '33333333-3333-4333-8333-333333333333',
    plantSlug: 'tomate',
    warnings: [],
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

export function buildWeatherRiskDay(
  overrides: Partial<WeatherRiskDay> = {}
): WeatherRiskDay {
  return { date: '2026-12-06', inSeason: true, ...overrides };
}

interface WeatherRiskDaysOptions {
  readonly asOf?: string;
  readonly pastDays?: number;
  readonly forecastDays?: number;
  readonly day?: Partial<WeatherRiskDay>;
  readonly byDate?: Readonly<Record<string, Partial<WeatherRiskDay>>>;
}

function shiftCalendarDay(date: string, offset: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + offset))
    .toISOString()
    .slice(0, 10);
}

export function buildWeatherRiskDays({
  asOf = '2026-12-06',
  pastDays = 7,
  forecastDays = 16,
  day = {},
  byDate = {}
}: WeatherRiskDaysOptions = {}): WeatherRiskDay[] {
  return Array.from({ length: pastDays + forecastDays }, (_, index) => {
    const date = shiftCalendarDay(asOf, index - pastDays);
    return buildWeatherRiskDay({ ...day, date, ...byDate[date] });
  });
}

export function buildInfectionEvent(
  overrides: Partial<InfectionEvent> = {}
): InfectionEvent {
  return {
    firstDay: '2026-12-05',
    requirementMetOn: '2026-12-06',
    lastDay: '2026-12-08',
    timing: 'underWay',
    ...overrides
  };
}

export function buildWeatherRiskEntry(
  overrides: Partial<WeatherRiskEntry> = {}
): WeatherRiskEntry {
  return {
    slug: 'mildiu-de-la-vid',
    name: 'Mildiu de la vid',
    category: 'disease',
    scientificName: 'Plasmopara viticola',
    approximate: false,
    daysWithoutWeather: 0,
    days: buildWeatherRiskDays({ day: { infection: 'notMet' } }),
    infectionEvents: [],
    affectedCrops: [],
    remedies: [buildOutlookRemedy()],
    attention: 'watch',
    ...overrides
  };
}

export function buildSeasonOnlyWeatherRiskEntry(
  overrides: Partial<WeatherRiskEntry> = {}
): WeatherRiskEntry {
  return {
    slug: 'arana-roja',
    name: 'Araña roja',
    category: 'pest',
    approximate: false,
    daysWithoutWeather: 0,
    days: buildWeatherRiskDays(),
    infectionEvents: [],
    affectedCrops: [],
    remedies: [buildOutlookRemedy()],
    attention: 'watch',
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
    weatherRisks: [],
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

function onlyEntryView(entry: WeatherRiskEntry): WeatherRiskEntryView {
  const view = buildWeatherRiskSectionView(
    buildAnomalyOutlook({ weatherRisks: [entry] })
  );
  if (view === null) throw new Error('Expected available view');
  const [entryView] = [...view.prominent, ...view.quiet, ...view.unrated];
  return entryView;
}

export function buildWeatherRiskEntryView(
  overrides: Partial<WeatherRiskEntry> = {}
): WeatherRiskEntryView {
  return onlyEntryView(buildWeatherRiskEntry(overrides));
}

export function buildSeasonOnlyWeatherRiskEntryView(
  overrides: Partial<WeatherRiskEntry> = {}
): WeatherRiskEntryView {
  return onlyEntryView(buildSeasonOnlyWeatherRiskEntry(overrides));
}
