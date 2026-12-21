import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type {
  TransplantDestination,
  TransplantDestinationGroup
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

export type TransplantPhase =
  'idle' | 'choosing' | 'placing' | 'submitting' | 'done';

export type TransplantMode = 'place' | 'unplaced';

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
  readonly returnPhase: 'choosing' | 'placing';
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
    mode: 'place',
    placement: initialPlacement(plan.items),
    dayError: null,
    returnPhase: 'choosing',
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
    mode: destination.placement === 'here' ? session.mode : 'unplaced',
    placement: initialPlacement(session.plan.items),
    failure: null,
    failureMark: null
  };
}

export function sessionDayError(
  session: TransplantSession
): TransplantDayError | null {
  return validateTransplantDay(session.day, session.plan.minDay, session.today);
}

export function sessionPositions(session: TransplantSession) {
  return session.mode === 'place'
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
    isElsewhere: session.destination?.placement === 'elsewhere'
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
