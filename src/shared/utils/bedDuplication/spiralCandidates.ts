import { COPY_CLEARANCE_CM } from './bedDuplicationTypes';

export interface SpiralOffset {
  readonly dx: number;
  readonly dy: number;
}

export interface SpiralCandidate extends SpiralOffset {
  readonly ring: number;
}

export function spiralStep(width: number, height: number): number {
  return Math.max(width, height) + COPY_CLEARANCE_CM;
}

function ringCells(ring: number): readonly (readonly [number, number])[] {
  const cells: [number, number][] = [];
  for (let i = -ring; i <= ring; i += 1) {
    cells.push([i, -ring], [i, ring]);
  }
  for (let j = -ring + 1; j < ring; j += 1) {
    cells.push([-ring, j], [ring, j]);
  }
  return cells;
}

function byDistance(
  a: readonly [number, number],
  b: readonly [number, number]
): number {
  return (
    Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]) ||
    a[1] - b[1] ||
    a[0] - b[0]
  );
}

const ringCache = new Map<string, readonly SpiralOffset[]>();

export function ringOffsets(
  ring: number,
  step: number
): readonly SpiralOffset[] {
  const key = `${ring}:${step}`;
  const cached = ringCache.get(key);
  if (cached) return cached;
  const offsets = ringCells(ring)
    .toSorted(byDistance)
    .map(([i, j]) => ({ dx: i * step, dy: j * step }));
  ringCache.set(key, offsets);
  return offsets;
}

export function* spiralCandidates(
  step: number,
  maxRing: number
): Generator<SpiralCandidate> {
  for (let ring = 1; ring <= maxRing; ring += 1) {
    for (const offset of ringOffsets(ring, step)) {
      yield { ring, ...offset };
    }
  }
}
