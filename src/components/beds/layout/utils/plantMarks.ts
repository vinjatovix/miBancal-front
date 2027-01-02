import type { PlantNumbers } from '../../../../shared/utils/plantNumbers';
import { effectiveRotation } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import type { ResolvedBed } from './layoutTypes';

export interface PlantHighlight {
  readonly bedId: string;
  readonly plantId: string;
}

export interface PlantMarks {
  readonly numbers: PlantNumbers;
  readonly highlight: PlantHighlight | null;
}

export interface PlantNumberDrawing {
  readonly value: number;
  readonly uprightRotation: number;
}

export const NUMBERED_NODE_CLASS = 'plant-number-node';

const EMPHASIS_CLASSES = {
  highlighted: `${NUMBERED_NODE_CLASS}--highlighted`,
  dimmed: `${NUMBERED_NODE_CLASS}--dimmed`
} as const;

const NUMBER_FONT_PX = 13;
const NUMBER_MIN_RADIUS_PX = 10;
const SEEDS_FONT_PX = 10;
const HOLE_MIN_RADIUS_PX = 13;
const HOLE_NUMBER_OFFSET_PX = -4;
const HOLE_SEEDS_OFFSET_PX = 7;

function fits(radiusCm: number, pxPerCm: number, minRadiusPx: number): boolean {
  const radiusPx = radiusCm * pxPerCm;
  return Number.isFinite(radiusPx) && radiusPx >= minRadiusPx;
}

export function plantNumberFontCm(
  radiusCm: number,
  pxPerCm: number
): number | null {
  return fits(radiusCm, pxPerCm, NUMBER_MIN_RADIUS_PX)
    ? NUMBER_FONT_PX / pxPerCm
    : null;
}

export interface HoleNumberSizes {
  readonly numberFontCm: number;
  readonly numberOffsetCm: number;
  readonly seedsFontCm: number;
  readonly seedsOffsetCm: number;
}

export function holeNumberSizes(
  radiusCm: number,
  pxPerCm: number
): HoleNumberSizes | null {
  if (!fits(radiusCm, pxPerCm, HOLE_MIN_RADIUS_PX)) return null;
  return {
    numberFontCm: NUMBER_FONT_PX / pxPerCm,
    numberOffsetCm: HOLE_NUMBER_OFFSET_PX / pxPerCm,
    seedsFontCm: SEEDS_FONT_PX / pxPerCm,
    seedsOffsetCm: HOLE_SEEDS_OFFSET_PX / pxPerCm
  };
}

export function plantNumberDrawing(
  marks: PlantMarks | undefined,
  bed: Pick<ResolvedBed, 'rotation' | 'shape'>,
  plantId: string
): PlantNumberDrawing | undefined {
  const value = marks?.numbers.get(plantId);
  if (value === undefined) return undefined;
  return { value, uprightRotation: -effectiveRotation(bed) };
}

export function plantEmphasisClass(
  marks: PlantMarks | undefined,
  bedId: string,
  plantId: string
): string {
  const highlight = marks?.highlight;
  if (highlight?.bedId !== bedId) return '';
  return highlight.plantId === plantId
    ? EMPHASIS_CLASSES.highlighted
    : EMPHASIS_CLASSES.dimmed;
}
