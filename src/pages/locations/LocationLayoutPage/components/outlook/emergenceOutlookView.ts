import type {
  AnomalyOutlook,
  AnomalyOutlookAvailable,
  AnomalyOutlookUnavailable,
  EmergenceWindow,
  OutlookRemedy
} from '../../../../../types/Location/AnomalyOutlook';
import { toFlightViews, type EmergenceFlightView } from './emergenceFlightView';
import {
  toAttentionView,
  toHemisphereView,
  toRemedyPurposeView,
  toUnavailableReasonView,
  type AttentionView,
  type RemedyPurposeView,
  type UnavailableReasonView
} from './outlookValueViews';

export interface OutlookRemedyView {
  readonly slug: string;
  readonly name: string;
  readonly purposes: readonly RemedyPurposeView[];
}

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

const ATTENTION_RANK: Record<AttentionView, number> = {
  now: 0,
  soon: 1,
  watch: 2,
  none: 3,
  unknown: 4
};

const PROMINENT_ATTENTIONS: ReadonlySet<AttentionView> = new Set([
  'now',
  'soon',
  'watch'
]);

const NAME_COLLATOR = new Intl.Collator('es', { sensitivity: 'base' });

function toRemedyView(remedy: OutlookRemedy): OutlookRemedyView {
  return {
    slug: remedy.slug,
    name: remedy.name,
    purposes: remedy.purposes.map(toRemedyPurposeView)
  };
}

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
    remedies: window.remedies.map(toRemedyView)
  };
}

function compareSlugs(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function compareWindows(
  left: EmergenceWindowView,
  right: EmergenceWindowView
): number {
  return (
    ATTENTION_RANK[left.attention] - ATTENTION_RANK[right.attention] ||
    NAME_COLLATOR.compare(left.name, right.name) ||
    compareSlugs(left.slug, right.slug)
  );
}

function toAvailableView(
  outlook: AnomalyOutlookAvailable
): EmergenceOutlookView {
  const windows = outlook.emergenceWindows
    .map(toWindowView)
    .toSorted(compareWindows);
  return {
    kind: 'available',
    asOf: outlook.asOf,
    southernHemisphere: toHemisphereView(outlook.hemisphere) === 'south',
    prominent: windows.filter((window) =>
      PROMINENT_ATTENTIONS.has(window.attention)
    ),
    quiet: windows.filter((window) => window.attention === 'none'),
    unrated: windows.filter((window) => window.attention === 'unknown'),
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
