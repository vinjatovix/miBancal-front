import {
  isKnownBedShapeKind,
  type KnownBedShapeKind
} from '../../../types/Bed/BedShape';
import type { BedEnvironment, BedType } from '../../../types/Bed/Bed';

export type BedFormShapeKind = KnownBedShapeKind | 'unknown';

export interface BedFormData {
  readonly name: string;
  readonly shapeKind: BedFormShapeKind;
  readonly width: string;
  readonly height: string;
  readonly diameter: string;
  readonly depth: string;
  readonly locationId: string;
  readonly bedType: BedType | '';
  readonly environment: BedEnvironment | '';
}

export type BedSizeField = 'width' | 'height' | 'diameter';

export interface BedFormSize {
  readonly width: number;
  readonly height: number;
}

export const SIZE_FIELDS_BY_SHAPE: Readonly<
  Record<BedFormShapeKind, readonly BedSizeField[]>
> = {
  rectangle: ['width', 'height'],
  circle: ['diameter'],
  unknown: ['width', 'height']
};

export function formSize(values: BedFormData): BedFormSize {
  const [first, second = first] = SIZE_FIELDS_BY_SHAPE[values.shapeKind];
  return { width: Number(values[first]), height: Number(values[second]) };
}

export function formShapeKind(values: BedFormData): KnownBedShapeKind {
  return isKnownBedShapeKind(values.shapeKind) ? values.shapeKind : 'rectangle';
}
