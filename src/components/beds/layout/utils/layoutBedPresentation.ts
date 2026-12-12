import { t } from '../../../../i18n/core/t';
import {
  effectiveRotation,
  geometryForShape
} from '../../../../shared/utils/bedShape/bedShapeGeometry';
import type { BedSizeDescription } from '../../../../shared/utils/bedShape/bedShapeTypes';
import type { ResolvedBed } from './layoutTypes';

type LabelledBed = Pick<ResolvedBed, 'name' | 'width' | 'height' | 'shape'>;

const BED_LABELS: Readonly<
  Record<BedSizeDescription, (bed: LabelledBed) => string>
> = {
  sides: (bed) =>
    t('bed.layout.bed_label', {
      name: bed.name,
      width: String(bed.width),
      height: String(bed.height)
    }),
  diameter: (bed) =>
    t('bed.layout.bed_label_round', {
      name: bed.name,
      diameter: String(bed.width)
    })
};

export function layoutBedTransform(
  bed: Pick<ResolvedBed, 'position' | 'rotation' | 'shape'>
): string {
  return `translate(${bed.position.x} ${bed.position.y}) rotate(${effectiveRotation(bed)})`;
}

export function layoutBedLabel(bed: LabelledBed): string {
  return BED_LABELS[geometryForShape(bed.shape).sizeDescription](bed);
}

export function canRotateBed<T extends Pick<ResolvedBed, 'shape'>>(
  bed: T | undefined
): bed is T {
  return bed !== undefined && geometryForShape(bed.shape).allowsRotation;
}
