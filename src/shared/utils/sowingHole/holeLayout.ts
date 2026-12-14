import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

export const HEX_STEP_CM = 0.2;
export const MAX_HEX_RING = 3;

interface HexCube {
  readonly q: number;
  readonly r: number;
  readonly s: number;
}

const HEX_DIRECTIONS: readonly HexCube[] = [
  { q: 1, r: 0, s: -1 },
  { q: 1, r: -1, s: 0 },
  { q: 0, r: -1, s: 1 },
  { q: -1, r: 0, s: 1 },
  { q: -1, r: 1, s: 0 },
  { q: 0, r: 1, s: -1 }
];

function hexToCartesian(cube: HexCube, center: Coordinates): Coordinates {
  const x = center.x + HEX_STEP_CM * (cube.q + cube.r * 0.5);
  const y = center.y + HEX_STEP_CM * (cube.r * (Math.sqrt(3) / 2));
  return { x, y };
}

export function generateHexagonalHoleCandidates(
  center: Coordinates
): readonly Coordinates[] {
  const candidates: Coordinates[] = [center];

  for (let ring = 1; ring <= MAX_HEX_RING; ring += 1) {
    let current: HexCube = {
      q: HEX_DIRECTIONS[4].q * ring,
      r: HEX_DIRECTIONS[4].r * ring,
      s: HEX_DIRECTIONS[4].s * ring
    };

    for (let dir = 0; dir < 6; dir += 1) {
      const step = HEX_DIRECTIONS[dir];
      for (let s = 0; s < ring; s += 1) {
        candidates.push(hexToCartesian(current, center));
        current = {
          q: current.q + step.q,
          r: current.r + step.r,
          s: current.s + step.s
        };
      }
    }
  }

  return candidates;
}

export function placeHoleSeeds(
  center: Coordinates,
  count: number,
  isFree: (point: Coordinates) => boolean
): readonly Coordinates[] | null {
  if (count <= 0) return [];
  const candidates = generateHexagonalHoleCandidates(center);
  const placed: Coordinates[] = [];

  for (const candidate of candidates) {
    if (isFree(candidate)) {
      placed.push(candidate);
      if (placed.length === count) {
        return placed;
      }
    }
  }

  return null;
}
