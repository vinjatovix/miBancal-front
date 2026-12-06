import type {
  EmergenceFlightOutlook,
  EmergenceProjection,
  EmergenceThresholdOutlook,
  ProjectionTypicalRange
} from '../../../../../types/Location/AnomalyOutlook';
import {
  toFlightStateView,
  toNoDateReasonView,
  toPointView,
  type FlightStateView,
  type NoDateReasonView,
  type PointView
} from './outlookValueViews';

export type ThresholdSituationView =
  | { readonly kind: 'reached'; readonly date: string }
  | { readonly kind: 'forecast'; readonly date: string }
  | {
      readonly kind: 'range';
      readonly earliest: string;
      readonly latest: string;
    }
  | {
      readonly kind: 'rangeOpen';
      readonly earliest: string;
      readonly after: string;
    }
  | { readonly kind: 'noDate'; readonly reason: NoDateReasonView }
  | { readonly kind: 'unknown' };

export interface EmergenceThresholdView {
  readonly point: PointView;
  readonly degreeDays: number;
  readonly approximate: boolean;
  readonly situation: ThresholdSituationView;
}

export interface EmergenceFlightView {
  readonly generation: number;
  readonly state: FlightStateView;
  readonly highlighted: boolean;
  readonly thresholds: readonly EmergenceThresholdView[];
}

const UNKNOWN_SITUATION: ThresholdSituationView = { kind: 'unknown' };

const POINT_RANK: Record<PointView, number> = {
  start: 0,
  peak: 1,
  end: 2,
  unknown: 3
};

function toRangeSituation(
  projection: ProjectionTypicalRange
): ThresholdSituationView {
  if ('latestAt' in projection && typeof projection.latestAt === 'string') {
    return {
      kind: 'range',
      earliest: projection.earliestAt,
      latest: projection.latestAt
    };
  }
  if (
    'latestAfter' in projection &&
    typeof projection.latestAfter === 'string'
  ) {
    return {
      kind: 'rangeOpen',
      earliest: projection.earliestAt,
      after: projection.latestAfter
    };
  }
  return UNKNOWN_SITUATION;
}

function toProjectionSituation(
  projection: EmergenceProjection
): ThresholdSituationView {
  switch (projection.kind) {
    case 'forecast':
      return { kind: 'forecast', date: projection.expectedAt };
    case 'typicalRange':
      return toRangeSituation(projection);
    case 'unavailable':
      return { kind: 'noDate', reason: toNoDateReasonView(projection.reason) };
    default:
      return UNKNOWN_SITUATION;
  }
}

function toSituationView(
  threshold: EmergenceThresholdOutlook
): ThresholdSituationView {
  switch (threshold.state) {
    case 'reached':
      return { kind: 'reached', date: threshold.reachedAt };
    case 'expected':
      return toProjectionSituation(threshold.projection);
    default:
      return UNKNOWN_SITUATION;
  }
}

function toThresholdView(
  threshold: EmergenceThresholdOutlook
): EmergenceThresholdView {
  return {
    point: toPointView(threshold.point),
    degreeDays: threshold.degreeDays,
    approximate: threshold.approximate,
    situation: toSituationView(threshold)
  };
}

function toThresholdViews(
  thresholds: readonly EmergenceThresholdOutlook[]
): EmergenceThresholdView[] {
  return thresholds
    .map(toThresholdView)
    .toSorted(
      (left, right) => POINT_RANK[left.point] - POINT_RANK[right.point]
    );
}

function highlightedPositions(
  states: readonly FlightStateView[]
): ReadonlySet<number> {
  const underway = states.flatMap((state, position) =>
    state === 'underway' ? [position] : []
  );
  if (underway.length > 0) return new Set(underway);
  const nextExpected = states.indexOf('expected');
  return new Set(nextExpected === -1 ? [] : [nextExpected]);
}

export function toFlightViews(
  flights: readonly EmergenceFlightOutlook[]
): EmergenceFlightView[] {
  const ordered = flights.toSorted(
    (left, right) => left.generation - right.generation
  );
  const states = ordered.map((flight) => toFlightStateView(flight.state));
  const highlighted = highlightedPositions(states);
  return ordered.map((flight, position) => ({
    generation: flight.generation,
    state: states[position],
    highlighted: highlighted.has(position),
    thresholds: toThresholdViews(flight.thresholds)
  }));
}
