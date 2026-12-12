import type { BedPlacement, BoundingBox } from '../bedShape/bedShapeTypes';
import { footprintsOverlap } from '../bedShape/footprintOverlap';
import { COPY_CLEARANCE_CM, type CopyPlacement } from './bedDuplicationTypes';
import {
  bodyOf,
  inflatedBodyOf,
  boxesIntersect,
  frameBounds,
  shiftBox,
  unionOfBoxes,
  type FrameBounds,
  type PlacementFrame,
  type ProbeBody
} from './placementProbe';
import { spiralCandidates, spiralStep } from './spiralCandidates';

export interface FindCopyPlacementsInput {
  readonly source: BedPlacement;
  readonly copies: number;
  readonly obstacles: readonly BedPlacement[];
  readonly frame: PlacementFrame;
}

interface SearchContext {
  readonly source: BedPlacement;
  readonly frame: PlacementFrame;
  readonly bounds: FrameBounds | null;
  readonly allowedOverflow: BoundingBox;
  readonly frameRings: number;
  readonly bodies: ProbeBody[];
  readonly step: number;
  readonly sourceBox: BoundingBox;
  readonly inflatedBox: BoundingBox;
  insideExhausted: boolean;
}

function shifted(source: BedPlacement, dx: number, dy: number): BedPlacement {
  return {
    ...source,
    position: { x: source.position.x + dx, y: source.position.y + dy }
  };
}

function frameRings(bounds: FrameBounds | null, step: number): number {
  if (!bounds) return 0;
  return Math.ceil(Math.max(bounds.width, bounds.height) / step) + 1;
}

function escapeRings(context: SearchContext): number {
  if (context.bodies.length === 0) return 1;
  const union = unionOfBoxes(context.bodies);
  const { sourceBox } = context;
  const reach = Math.max(
    sourceBox.minX - union.minX,
    sourceBox.minY - union.minY,
    union.maxX - sourceBox.maxX,
    union.maxY - sourceBox.maxY,
    0
  );
  return Math.ceil(reach / context.step) + 2;
}

function overflowOf(box: BoundingBox, bounds: FrameBounds | null): BoundingBox {
  const width = bounds?.width ?? Infinity;
  const height = bounds?.height ?? Infinity;
  return {
    minX: Math.max(0, -box.minX),
    minY: Math.max(0, -box.minY),
    maxX: Math.max(0, box.maxX - width),
    maxY: Math.max(0, box.maxY - height)
  };
}

function isAsInsideAsSource(
  box: BoundingBox,
  allowed: BoundingBox,
  bounds: FrameBounds | null
): boolean {
  if (!bounds) return true;
  return (
    Math.max(0, -box.minX) <= allowed.minX &&
    Math.max(0, -box.minY) <= allowed.minY &&
    Math.max(0, box.maxX - bounds.width) <= allowed.maxX &&
    Math.max(0, box.maxY - bounds.height) <= allowed.maxY
  );
}

function isFreeAt(context: SearchContext, dx: number, dy: number): boolean {
  const box = shiftBox(context.inflatedBox, dx, dy);
  let candidateBody: ProbeBody | null = null;
  for (const obstacle of context.bodies) {
    if (boxesIntersect(box, obstacle.box)) {
      candidateBody ??= inflatedBodyOf(
        shifted(context.source, dx, dy),
        COPY_CLEARANCE_CM
      );
      if (footprintsOverlap(candidateBody.footprint, obstacle.footprint)) {
        return false;
      }
    }
  }
  return true;
}

function locateOutsideCandidate(context: SearchContext): BedPlacement | null {
  const escape = escapeRings(context);
  const totalRings = Math.max(context.frameRings, escape) + escape;
  for (const { dx, dy } of spiralCandidates(context.step, totalRings)) {
    if (isFreeAt(context, dx, dy)) {
      return shifted(context.source, dx, dy);
    }
  }
  return null;
}

function locateOnSpiral(context: SearchContext): BedPlacement | null {
  if (context.insideExhausted) {
    return locateOutsideCandidate(context);
  }
  const escape = escapeRings(context);
  const insideRings = Math.max(context.frameRings, escape);
  let firstOutside: BedPlacement | null = null;
  for (const { ring, dx, dy } of spiralCandidates(
    context.step,
    insideRings + escape
  )) {
    if (firstOutside && ring > insideRings) break;
    const box = shiftBox(context.sourceBox, dx, dy);
    const inside = isAsInsideAsSource(
      box,
      context.allowedOverflow,
      context.bounds
    );
    if (!inside && firstOutside) continue;
    if (!isFreeAt(context, dx, dy)) continue;
    if (inside) return shifted(context.source, dx, dy);
    firstOutside = shifted(context.source, dx, dy);
  }
  if (firstOutside) {
    context.insideExhausted = true;
    return firstOutside;
  }
  return null;
}

function belowEverything(context: SearchContext): BedPlacement {
  const union = unionOfBoxes([...context.bodies, bodyOf(context.source)]);
  const { box } = bodyOf(context.source);
  return shifted(
    context.source,
    union.minX - box.minX,
    union.maxY + 2 * COPY_CLEARANCE_CM - box.minY
  );
}

function locate(context: SearchContext): BedPlacement {
  return locateOnSpiral(context) ?? belowEverything(context);
}

export function findCopyPlacements({
  source,
  copies,
  obstacles,
  frame
}: FindCopyPlacementsInput): readonly CopyPlacement[] {
  const bounds = frameBounds(frame);
  const sourceBox = bodyOf(source).box;
  const allowedOverflow = overflowOf(sourceBox, bounds);
  const step = spiralStep(source.width, source.height);
  const context: SearchContext = {
    source,
    frame,
    bounds,
    allowedOverflow,
    frameRings: frameRings(bounds, step),
    bodies: obstacles.map(bodyOf),
    step,
    sourceBox,
    inflatedBox: inflatedBodyOf(source, COPY_CLEARANCE_CM).box,
    insideExhausted: false
  };
  const placements: CopyPlacement[] = [];
  for (let index = 0; index < copies; index += 1) {
    const placed = locate(context);
    const body = bodyOf(placed);
    context.bodies.push(body);
    placements.push({
      position: placed.position,
      rotation: placed.rotation,
      insideFrame: isAsInsideAsSource(body.box, allowedOverflow, bounds)
    });
  }
  return placements;
}
