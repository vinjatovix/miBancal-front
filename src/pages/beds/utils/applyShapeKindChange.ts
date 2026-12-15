import type { KnownBedShapeKind } from '../../../types/Bed/BedShape';
import type { BedFormErrors, BedFormField } from './validateBedForm';
import type { BedFormData } from './bedFormShape';

const SHAPE_DEPENDENT_FIELDS: readonly BedFormField[] = [
  'shapeKind',
  'width',
  'height',
  'diameter'
];

function positiveSide(raw: string): number | null {
  const trimmed = raw.trim();
  const parsed = Number(trimmed);
  return trimmed !== '' && Number.isFinite(parsed) && parsed > 0
    ? parsed
    : null;
}

function shorterSide(form: BedFormData): string {
  const sides = [form.width, form.height]
    .map(positiveSide)
    .filter((side): side is number => side !== null);
  return sides.length === 0 ? form.diameter : String(Math.min(...sides));
}

function toCircle(form: BedFormData): BedFormData {
  if (form.shapeKind === 'circle') return form;
  return { ...form, shapeKind: 'circle', diameter: shorterSide(form) };
}

function toRectangle(form: BedFormData): BedFormData {
  if (form.shapeKind !== 'circle') return { ...form, shapeKind: 'rectangle' };
  return {
    ...form,
    shapeKind: 'rectangle',
    width: form.diameter,
    height: form.diameter
  };
}

const TRANSITIONS: Readonly<
  Record<KnownBedShapeKind, (form: BedFormData) => BedFormData>
> = {
  rectangle: toRectangle,
  circle: toCircle
};

export function applyShapeKindChange(
  form: BedFormData,
  next: KnownBedShapeKind
): BedFormData {
  return TRANSITIONS[next](form);
}

export function withoutShapeErrors(errors: BedFormErrors): BedFormErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(
      ([field]) =>
        !(SHAPE_DEPENDENT_FIELDS as readonly string[]).includes(field)
    )
  );
}
