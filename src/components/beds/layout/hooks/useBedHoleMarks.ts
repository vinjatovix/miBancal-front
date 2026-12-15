import { useMemo } from 'react';

import { holeHitPolygon } from '../../../../shared/utils/sowingHole/holeHitArea';
import {
  groupHoleMarks,
  HOLE_MARK_RADIUS_CM,
  holeHitRadiusCm,
  type HoleMark
} from '../../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { ResolvedBed } from '../utils/layoutTypes';

export interface BedHoleMarks {
  readonly marks: readonly HoleMark[];
  readonly loose: readonly CropPlacementItem[];
  readonly hitPolygons: ReadonlyMap<string, readonly Coordinates[]>;
}

const ORIGIN: Coordinates = { x: 0, y: 0 };
const NO_CROPS: readonly CropPlacementItem[] = [];
const NO_HOLE_MARKS: BedHoleMarks = {
  marks: [],
  loose: NO_CROPS,
  hitPolygons: new Map()
};

function relativeHitPolygons(
  marks: readonly HoleMark[],
  hitRadiusCm: number
): ReadonlyMap<string, readonly Coordinates[]> {
  return new Map(
    marks.map((mark) => {
      const neighbors = marks
        .filter((other) => other !== mark)
        .map((other) => ({
          x: other.position.x - mark.position.x,
          y: other.position.y - mark.position.y
        }));
      return [mark.id, holeHitPolygon(ORIGIN, neighbors, hitRadiusCm)];
    })
  );
}

export function buildBedHoleMarks(
  bed: Pick<ResolvedBed, 'bedType'>,
  crops: readonly CropPlacementItem[],
  hitRadiusCm: number
): BedHoleMarks {
  if (bed.bedType !== 'seedbed') {
    return { marks: [], loose: crops, hitPolygons: new Map() };
  }
  const { marks, loose } = groupHoleMarks(crops);
  return {
    marks,
    loose,
    hitPolygons: relativeHitPolygons(marks, hitRadiusCm)
  };
}

export function useBedHoleMarks(
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  pxPerCm: number,
  isSowing = false
): (bedId: string) => BedHoleMarks {
  const hitRadiusCm = isSowing ? HOLE_MARK_RADIUS_CM : holeHitRadiusCm(pxPerCm);
  return useMemo(() => {
    const byBed = new Map(
      beds.map((bed) => [
        bed.id,
        buildBedHoleMarks(bed, cropsByBed.get(bed.id) ?? NO_CROPS, hitRadiusCm)
      ])
    );
    return (bedId: string) => byBed.get(bedId) ?? NO_HOLE_MARKS;
  }, [beds, cropsByBed, hitRadiusCm]);
}
