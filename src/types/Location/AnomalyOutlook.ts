import type { RemedyPurpose } from '../Anomaly/Anomaly';

export const OUTLOOK_UNAVAILABLE_REASONS = ['noSiteCoordinates'] as const;
export type AnomalyOutlookUnavailableReason =
  (typeof OUTLOOK_UNAVAILABLE_REASONS)[number];

export const HEMISPHERES = ['north', 'south'] as const;
export type Hemisphere = (typeof HEMISPHERES)[number];

export const OUTLOOK_ATTENTIONS = ['now', 'soon', 'watch', 'none'] as const;
export type OutlookAttention = (typeof OUTLOOK_ATTENTIONS)[number];

export const EMERGENCE_POINTS = ['start', 'peak', 'end'] as const;
export type EmergencePoint = (typeof EMERGENCE_POINTS)[number];

export const EMERGENCE_FLIGHT_STATES = [
  'expected',
  'underway',
  'over'
] as const;
export type EmergenceFlightState = (typeof EMERGENCE_FLIGHT_STATES)[number];

export const EMERGENCE_NO_DATE_REASONS = [
  'weatherHistoryIncomplete',
  'typicalTemperaturesUnavailable',
  'notReachedWithinYear'
] as const;
export type EmergenceNoDateReason = (typeof EMERGENCE_NO_DATE_REASONS)[number];

export const WEATHER_RISK_CATEGORIES = ['disease', 'pest'] as const;
export type WeatherRiskCategory = (typeof WEATHER_RISK_CATEGORIES)[number];

export const INFECTION_DAY_STATES = [
  'met',
  'notMet',
  'withoutWeather'
] as const;
export type InfectionDayState = (typeof INFECTION_DAY_STATES)[number];

export const INFECTION_EVENT_TIMINGS = [
  'ended',
  'underWay',
  'expected'
] as const;
export type InfectionEventTiming = (typeof INFECTION_EVENT_TIMINGS)[number];

export const REMEDY_PURPOSES: readonly RemedyPurpose[] = [
  'preventive',
  'curative'
];

export type OutlookCropWarning = 'greenhouse';

export interface OutlookCrop {
  readonly plantInstanceId: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly plantSlug: string;
  readonly warnings: readonly OutlookCropWarning[];
}

export interface OutlookRemedy {
  readonly slug: string;
  readonly name: string;
  readonly purposes: readonly RemedyPurpose[];
}

export interface ProjectionForecast {
  readonly kind: 'forecast';
  readonly expectedAt: string;
}

export interface ProjectionTypicalRangeBounded {
  readonly kind: 'typicalRange';
  readonly earliestAt: string;
  readonly latestAt: string;
}

export interface ProjectionTypicalRangeOpen {
  readonly kind: 'typicalRange';
  readonly earliestAt: string;
  readonly latestAfter: string;
}

export type ProjectionTypicalRange =
  | ProjectionTypicalRangeBounded
  | ProjectionTypicalRangeOpen;

export interface EmergenceProjectionUnavailable {
  readonly kind: 'unavailable';
  readonly reason: EmergenceNoDateReason;
}

export type EmergenceProjection =
  | ProjectionForecast
  | ProjectionTypicalRange
  | EmergenceProjectionUnavailable;

interface EmergenceThresholdBase {
  readonly point: EmergencePoint;
  readonly degreeDays: number;
  readonly approximate: boolean;
}

export interface EmergenceThresholdReached extends EmergenceThresholdBase {
  readonly state: 'reached';
  readonly reachedAt: string;
}

export interface EmergenceThresholdExpected extends EmergenceThresholdBase {
  readonly state: 'expected';
  readonly projection: EmergenceProjection;
}

export type EmergenceThresholdOutlook =
  | EmergenceThresholdReached
  | EmergenceThresholdExpected;

export interface EmergenceFlightOutlook {
  readonly generation: number;
  readonly state: EmergenceFlightState;
  readonly thresholds: readonly EmergenceThresholdOutlook[];
}

export interface EmergenceWindow {
  readonly slug: string;
  readonly name: string;
  readonly scientificName?: string;
  readonly countFrom: string;
  readonly started: boolean;
  readonly accumulatedDegreeDays: number;
  readonly daysWithoutWeather: number;
  readonly approximate: boolean;
  readonly flights: readonly EmergenceFlightOutlook[];
  readonly affectedCrops: readonly OutlookCrop[];
  readonly remedies: readonly OutlookRemedy[];
  readonly attention: OutlookAttention;
}

export interface WeatherRiskDay {
  readonly date: string;
  readonly inSeason: boolean;
  readonly infection?: InfectionDayState;
}

export interface InfectionEvent {
  readonly firstDay: string;
  readonly requirementMetOn: string;
  readonly lastDay: string;
  readonly timing: InfectionEventTiming;
}

export interface WeatherRiskEntry {
  readonly slug: string;
  readonly name: string;
  readonly category: WeatherRiskCategory;
  readonly scientificName?: string;
  readonly approximate: boolean;
  readonly daysWithoutWeather: number;
  readonly days: readonly WeatherRiskDay[];
  readonly infectionEvents: readonly InfectionEvent[];
  readonly affectedCrops: readonly OutlookCrop[];
  readonly remedies: readonly OutlookRemedy[];
  readonly attention: OutlookAttention;
}

export interface AnomalyOutlookUnavailable {
  readonly status: 'unavailable';
  readonly reason: AnomalyOutlookUnavailableReason;
}

export interface AnomalyOutlookAvailable {
  readonly status: 'available';
  readonly asOf: string;
  readonly hemisphere: Hemisphere;
  readonly emergenceWindows: readonly EmergenceWindow[];
  readonly weatherRisks: readonly WeatherRiskEntry[];
  readonly cropsWithoutAnomalyList: readonly OutlookCrop[];
}

export type AnomalyOutlook =
  | AnomalyOutlookUnavailable
  | AnomalyOutlookAvailable;
