import type {
  AnomalyOutlook,
  AnomalyOutlookAvailable,
  AnomalyOutlookUnavailable,
  EmergenceWindow,
  OutlookCrop
} from '../../../../../types/Location/AnomalyOutlook';
import { toFlightViews, type EmergenceFlightView } from './emergenceFlightView';
import { groupByAttention } from './outlookOrdering';
import { toRemedyView, type OutlookRemedyView } from './outlookRemedyView';
import {
  toAttentionView,
  toHemisphereView,
  toUnavailableReasonView,
  type AttentionView,
  type UnavailableReasonView
} from './outlookValueViews';

export interface EmergenceWindowView {
  readonly slug: string;
  readonly name: string;
  readonly scientificName?: string;
  readonly attention: AttentionView;
  readonly countFrom: string;
  readonly started: boolean;
  readonly accumulatedDegreeDays: number;
  readonly daysWithoutWeather: number;
  readonly approximate: boolean;
  readonly flights: readonly EmergenceFlightView[];
  readonly remedies: readonly OutlookRemedyView[];
  readonly affectedCrops: readonly OutlookCrop[];
}

export type EmergenceOutlookView =
  | { readonly kind: 'unavailable'; readonly reason: UnavailableReasonView }
  | {
      readonly kind: 'available';
      readonly asOf: string;
      readonly southernHemisphere: boolean;
      readonly prominent: readonly EmergenceWindowView[];
      readonly quiet: readonly EmergenceWindowView[];
      readonly unrated: readonly EmergenceWindowView[];
      readonly total: number;
    };

function toWindowView(window: EmergenceWindow): EmergenceWindowView {
  return {
    slug: window.slug,
    name: window.name,
    scientificName: window.scientificName,
    attention: toAttentionView(window.attention),
    countFrom: window.countFrom,
    started: window.started,
    accumulatedDegreeDays: window.accumulatedDegreeDays,
    daysWithoutWeather: window.daysWithoutWeather,
    approximate: window.approximate,
    flights: toFlightViews(window.flights),
    remedies: window.remedies.map(toRemedyView),
    affectedCrops: window.affectedCrops
  };
}

function toAvailableView(
  outlook: AnomalyOutlookAvailable
): EmergenceOutlookView {
  const windows = outlook.emergenceWindows.map(toWindowView);
  return {
    kind: 'available',
    asOf: outlook.asOf,
    southernHemisphere: toHemisphereView(outlook.hemisphere) === 'south',
    ...groupByAttention(windows),
    total: windows.length
  };
}

function toUnavailableView(
  outlook: AnomalyOutlookUnavailable
): EmergenceOutlookView {
  return {
    kind: 'unavailable',
    reason:
      outlook.status === 'unavailable'
        ? toUnavailableReasonView(outlook.reason)
        : 'unknown'
  };
}

export function buildEmergenceOutlookView(
  outlook: AnomalyOutlook
): EmergenceOutlookView {
  return outlook.status === 'available'
    ? toAvailableView(outlook)
    : toUnavailableView(outlook);
}
