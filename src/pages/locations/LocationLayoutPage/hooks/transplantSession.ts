import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  DESTINATION_PLACEMENTS,
  type TransplantDestination,
  type TransplantDestinationGroup
} from './transplantDestinations';
import type { TransplantFailure } from './transplantFailure';
import type { TransplantPlan } from './transplantPlan';
import {
  initialPlacement,
  validateTransplantDay,
  type TransplantDayError,
  type TransplantPlacementContext,
  type TransplantPlacementState
} from './transplantPlacementState';

export const TRANSPLANT_PHASES = {
  idle: 'idle',
  choosing: 'choosing',
  placing: 'placing',
  submitting: 'submitting',
  done: 'done'
} as const;

export type TransplantPhase =
  (typeof TRANSPLANT_PHASES)[keyof typeof TRANSPLANT_PHASES];

export type TransplantOriginPhase =
  typeof TRANSPLANT_PHASES.choosing | typeof TRANSPLANT_PHASES.placing;

export const TRANSPLANT_MODES = {
  place: 'place',
  unplaced: 'unplaced'
} as const;

export type TransplantMode =
  (typeof TRANSPLANT_MODES)[keyof typeof TRANSPLANT_MODES];

export interface GestureTrack {
  readonly from: Point;
  readonly to: Point;
  readonly cropId: string | null;
}

export interface TransplantFailureMark {
  readonly cropIds: readonly string[];
  readonly collidingCropId?: string;
}

export interface TransplantSession {
  readonly plan: TransplantPlan;
  readonly today: string;
  readonly destination: TransplantDestination | null;
  readonly day: string;
  readonly mode: TransplantMode;
  readonly placement: TransplantPlacementState;
  readonly dayError: TransplantDayError | null;
  readonly failure: TransplantFailure | null;
  readonly failureMark: TransplantFailureMark | null;
}

export interface TransplantOutcome {
  readonly count: number;
  readonly bedName: string;
  readonly locationId: string;
  readonly locationName: string;
  readonly isElsewhere: boolean;
}

export function openSession(
  plan: TransplantPlan,
  today: string
): TransplantSession {
  return {
    plan,
    today,
    destination: null,
    day: today,
    mode: TRANSPLANT_MODES.place,
    placement: initialPlacement(plan.items),
    dayError: null,
    failure: null,
    failureMark: null
  };
}

export function withDestination(
  session: TransplantSession,
  destination: TransplantDestination
): TransplantSession {
  if (session.destination?.id === destination.id) return session;
  return {
    ...session,
    destination,
    mode:
      destination.placement === DESTINATION_PLACEMENTS.here
        ? session.mode
        : TRANSPLANT_MODES.unplaced,
    placement: initialPlacement(session.plan.items),
    failure: null,
    failureMark: null
  };
}

export function withoutDestination(
  session: TransplantSession
): TransplantSession {
  return {
    ...session,
    destination: null,
    placement: initialPlacement(session.plan.items)
  };
}

export function sessionDayError(
  session: TransplantSession
): TransplantDayError | null {
  return validateTransplantDay(session.day, session.plan.minDay, session.today);
}

export function sessionPositions(session: TransplantSession) {
  return session.mode === TRANSPLANT_MODES.place
    ? session.placement.positions
    : new Map<string, never>();
}

export function successMessageParams(session: TransplantSession) {
  return {
    count: session.plan.items.length,
    bed: session.destination?.name ?? ''
  };
}

export function outcomeOf(session: TransplantSession): TransplantOutcome {
  return {
    count: session.plan.items.length,
    bedName: session.destination?.name ?? '',
    locationId: session.destination?.locationId ?? '',
    locationName: session.destination?.locationName ?? '',
    isElsewhere:
      session.destination?.placement === DESTINATION_PLACEMENTS.elsewhere
  };
}

export function findDestination(
  groups: readonly TransplantDestinationGroup[],
  id: string
): TransplantDestination | undefined {
  return groups.flatMap((group) => group.beds).find((bed) => bed.id === id);
}

export interface ResolvedPlacementContext extends TransplantPlacementContext {
  readonly bed: ResolvedBed;
}

export function placementContextFor(
  session: TransplantSession | null,
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
): ResolvedPlacementContext | null {
  const destinationId = session?.destination?.id;
  const bed = beds.find((candidate) => candidate.id === destinationId);
  if (!session || !bed) return null;
  return {
    bed,
    destinationCrops: cropsByBed.get(bed.id) ?? [],
    items: session.plan.items
  };
}

export function placedTargets(session: TransplantSession | null) {
  if (!session) return [];
  const { positions } = session.placement;
  return session.plan.items.flatMap((crop) => {
    const position = positions.get(crop.id);
    return position
      ? [{ id: crop.id, position, vitalRadius: crop.vitalRadius }]
      : [];
  });
}
