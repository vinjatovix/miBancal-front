export interface PlacingBatch {
  readonly bedId: string;
  readonly bedName: string;
  readonly cropIds: ReadonlySet<string>;
}

interface Identified {
  readonly id: string;
}

export interface PlacingProgress {
  readonly placed: number;
  readonly remaining: number;
}

type CropsByBed = ReadonlyMap<string, readonly Identified[]>;

function countOf(
  { bedId, cropIds }: PlacingBatch,
  cropsByBed: CropsByBed
): number {
  return (cropsByBed.get(bedId) ?? []).filter(({ id }) => cropIds.has(id))
    .length;
}

export function placingProgressOf(
  batch: PlacingBatch,
  placedByBed: CropsByBed,
  unplacedByBed: CropsByBed
): PlacingProgress {
  return {
    placed: countOf(batch, placedByBed),
    remaining: countOf(batch, unplacedByBed)
  };
}
