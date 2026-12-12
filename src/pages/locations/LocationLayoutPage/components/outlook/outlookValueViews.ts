import type { RemedyPurpose } from '../../../../../types/Anomaly/Anomaly';
import {
  EMERGENCE_FLIGHT_STATES,
  EMERGENCE_NO_DATE_REASONS,
  EMERGENCE_POINTS,
  HEMISPHERES,
  INFECTION_DAY_STATES,
  INFECTION_EVENT_TIMINGS,
  OUTLOOK_ATTENTIONS,
  OUTLOOK_UNAVAILABLE_REASONS,
  REMEDY_PURPOSES,
  WEATHER_RISK_CATEGORIES,
  type AnomalyOutlookUnavailableReason,
  type EmergenceFlightState,
  type EmergenceNoDateReason,
  type EmergencePoint,
  type Hemisphere,
  type InfectionDayState,
  type InfectionEventTiming,
  type OutlookAttention,
  type WeatherRiskCategory
} from '../../../../../types/Location/AnomalyOutlook';

export type UnknownValue = 'unknown';
export type AttentionView = OutlookAttention | UnknownValue;
export type UnavailableReasonView =
  | AnomalyOutlookUnavailableReason
  | UnknownValue;
export type HemisphereView = Hemisphere | UnknownValue;
export type PointView = EmergencePoint | UnknownValue;
export type FlightStateView = EmergenceFlightState | UnknownValue;
export type NoDateReasonView = EmergenceNoDateReason | UnknownValue;
export type RemedyPurposeView = RemedyPurpose | UnknownValue;
export type CategoryView = WeatherRiskCategory | UnknownValue;
export type InfectionDayView = InfectionDayState | UnknownValue;
export type InfectionTimingView = InfectionEventTiming | UnknownValue;

function knownOrUnknown<T extends string>(
  known: readonly T[],
  value: string
): T | UnknownValue {
  return known.find((candidate) => candidate === value) ?? 'unknown';
}

export function toAttentionView(value: string): AttentionView {
  return knownOrUnknown(OUTLOOK_ATTENTIONS, value);
}

export function toUnavailableReasonView(value: string): UnavailableReasonView {
  return knownOrUnknown(OUTLOOK_UNAVAILABLE_REASONS, value);
}

export function toHemisphereView(value: string): HemisphereView {
  return knownOrUnknown(HEMISPHERES, value);
}

export function toPointView(value: string): PointView {
  return knownOrUnknown(EMERGENCE_POINTS, value);
}

export function toFlightStateView(value: string): FlightStateView {
  return knownOrUnknown(EMERGENCE_FLIGHT_STATES, value);
}

export function toNoDateReasonView(value: string): NoDateReasonView {
  return knownOrUnknown(EMERGENCE_NO_DATE_REASONS, value);
}

export function toRemedyPurposeView(value: string): RemedyPurposeView {
  return knownOrUnknown(REMEDY_PURPOSES, value);
}

export function toCategoryView(value: string): CategoryView {
  return knownOrUnknown(WEATHER_RISK_CATEGORIES, value);
}

export function toInfectionDayView(value: string): InfectionDayView {
  return knownOrUnknown(INFECTION_DAY_STATES, value);
}

export function toInfectionTimingView(value: string): InfectionTimingView {
  return knownOrUnknown(INFECTION_EVENT_TIMINGS, value);
}
