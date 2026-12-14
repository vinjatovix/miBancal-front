export const SEEDS_PER_HOLE_MIN = 1;
export const SEEDS_PER_HOLE_MAX = 20;

export interface PlantWithPhenologySowing {
  readonly phenology?: {
    readonly sowing?: {
      readonly seedsPerHole?: {
        readonly min?: number;
      };
    };
  };
}

export function proposedSeedsPerHole(
  plant?: PlantWithPhenologySowing | null
): number {
  const min = plant?.phenology?.sowing?.seedsPerHole?.min;
  if (typeof min !== 'number' || Number.isNaN(min)) {
    return SEEDS_PER_HOLE_MIN;
  }
  return Math.min(
    SEEDS_PER_HOLE_MAX,
    Math.max(SEEDS_PER_HOLE_MIN, Math.round(min))
  );
}

export const proposeSeedsPerHole = proposedSeedsPerHole;

export function parseSeedsPerHole(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) &&
      raw >= SEEDS_PER_HOLE_MIN &&
      raw <= SEEDS_PER_HOLE_MAX
      ? raw
      : null;
  }

  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (
    !Number.isInteger(parsed) ||
    parsed < SEEDS_PER_HOLE_MIN ||
    parsed > SEEDS_PER_HOLE_MAX
  ) {
    return null;
  }

  return parsed;
}
