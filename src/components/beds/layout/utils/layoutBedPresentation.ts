import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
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

export function withUnplacedCount(label: string, count: number): string {
  if (count <= 0) return label;
  const suffix = t('transplant.unplaced.count_suffix', { count });
  return `${label} · ${suffix}`;
}

export function layoutBedLabel(
  bed: LabelledBed & { readonly id?: string },
  unplacedCountByBed?: ReadonlyMap<string, number>
): string {
  const label = BED_LABELS[geometryForShape(bed.shape).sizeDescription](bed);
  const count = bed.id ? (unplacedCountByBed?.get(bed.id) ?? 0) : 0;
  return withUnplacedCount(label, count);
}

export function canRotateBed<T extends Pick<ResolvedBed, 'shape'>>(
  bed: T | undefined
): bed is T {
  return bed !== undefined && geometryForShape(bed.shape).allowsRotation;
}
