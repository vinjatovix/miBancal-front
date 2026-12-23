import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type {
  CropPlacementItem,
  PlantingBed,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  distributeTransplant,
  evaluateTransplantConflicts,
  type TransplantConflict,
  type TransplantGesture
} from './transplantDistribution';

export interface TransplantPlacementState {
  readonly pending: readonly string[];
  readonly positions: ReadonlyMap<string, Point>;
  readonly conflicts: ReadonlyMap<string, TransplantConflict>;
}

export interface TransplantPlacementContext {
  readonly bed: PlantingBed;
  readonly destinationCrops: readonly CropPlacementItem[];
  readonly items: readonly UnplacedCrop[];
}

export const TRANSPLANT_DAY_ERRORS = {
  required: 'required',
  beforeEntry: 'beforeEntry',
  afterToday: 'afterToday',
  server: 'server'
} as const;

export type TransplantDayError =
  (typeof TRANSPLANT_DAY_ERRORS)[keyof typeof TRANSPLANT_DAY_ERRORS];

const NO_CONFLICTS: ReadonlyMap<string, TransplantConflict> = new Map();

export function initialPlacement(
  items: readonly UnplacedCrop[]
): TransplantPlacementState {
  return {
    pending: items.map((crop) => crop.id),
    positions: new Map(),
    conflicts: NO_CONFLICTS
  };
}

export function canConfirmPlacement(state: TransplantPlacementState): boolean {
  return state.pending.length === 0 && state.conflicts.size === 0;
}

function withPositions(
  context: TransplantPlacementContext,
  positions: ReadonlyMap<string, Point>
): TransplantPlacementState {
  return {
    pending: context.items
      .filter((crop) => !positions.has(crop.id))
      .map((crop) => crop.id),
    positions,
    conflicts: evaluateTransplantConflicts(
      context.bed,
      context.destinationCrops,
      context.items,
      positions
    )
  };
}

export function placedItems(
  context: TransplantPlacementContext,
  positions: ReadonlyMap<string, Point>
): readonly CropPlacementItem[] {
  return context.items.flatMap((crop) => {
    const position = positions.get(crop.id);
    return position ? [{ ...crop, position }] : [];
  });
}

export function placeWithGesture(
  state: TransplantPlacementState,
  context: TransplantPlacementContext,
  gesture: TransplantGesture
): TransplantPlacementState {
  const pendingIds = new Set(state.pending);
  const distribution = distributeTransplant({
    bed: context.bed,
    destinationCrops: context.destinationCrops,
    placed: placedItems(context, state.positions),
    pending: context.items.filter((crop) => pendingIds.has(crop.id)),
    gesture
  });
  return withPositions(
    context,
    new Map([...state.positions, ...distribution.positions])
  );
}

export function movePlaced(
  state: TransplantPlacementState,
  context: TransplantPlacementContext,
  cropId: string,
  position: Point
): TransplantPlacementState {
  if (!state.positions.has(cropId)) return state;
  return withPositions(
    context,
    new Map([...state.positions, [cropId, position]])
  );
}

export function unplaceCrop(
  state: TransplantPlacementState,
  context: TransplantPlacementContext,
  cropId: string
): TransplantPlacementState {
  if (!state.positions.has(cropId)) return state;
  const positions = new Map(state.positions);
  positions.delete(cropId);
  return withPositions(context, positions);
}

export function validateTransplantDay(
  day: string,
  minDay: string | null,
  today: string
): TransplantDayError | null {
  if (day === '') return TRANSPLANT_DAY_ERRORS.required;
  if (minDay !== null && day < minDay) return TRANSPLANT_DAY_ERRORS.beforeEntry;
  return day > today ? TRANSPLANT_DAY_ERRORS.afterToday : null;
}
