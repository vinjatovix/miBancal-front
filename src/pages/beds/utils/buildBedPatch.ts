import type { Bed, UpdateBedRequest } from '../../../types/Bed/Bed';
import {
  isKnownBedShapeKind,
  toBedShapeInput,
  type BedShape,
  type BedShapeInput
} from '../../../types/Bed/BedShape';
import { recenterPlacement } from '../../../shared/utils/bedShape/recenterPlacement';
import { formSize, type BedFormSize } from './bedFormShape';
import type { BedFormData, BedFormShapeKind } from './validateBedForm';

function changed<T>(next: T, previous: T | null | undefined): T | undefined {
  return next === previous ? undefined : next;
}

function classificationChange<T extends string>(
  original: T | null | undefined,
  next: T | ''
): T | null | undefined {
  return changed(next === '' ? null : next, original ?? null);
}

function shapeChange(
  original: BedShape,
  next: BedFormShapeKind
): BedShapeInput | undefined {
  if (!isKnownBedShapeKind(next) || next === original.kind) return undefined;
  return toBedShapeInput(next);
}

function locationChange(
  original: string | null,
  next: string
): string | undefined {
  const trimmed = next.trim();
  return trimmed ? changed(trimmed, original) : undefined;
}

function placementChange(
  original: Bed,
  shape: BedShapeInput | undefined,
  size: BedFormSize
): UpdateBedRequest {
  const position = original.position;
  const resized =
    size.width !== original.width || size.height !== original.height;
  if (!position || (!shape && !resized)) return {};
  const previousRotation = original.rotation ?? 0;
  const next = recenterPlacement(
    { ...original, position, rotation: previousRotation },
    { shape: shape ? { kind: shape.kind } : original.shape, ...size }
  );
  return {
    position: next.position,
    rotation: changed(next.rotation, previousRotation)
  };
}

function withoutUndefined(patch: UpdateBedRequest): UpdateBedRequest {
  return Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined)
  ) as UpdateBedRequest;
}

export function buildBedPatch(
  original: Bed,
  values: BedFormData
): UpdateBedRequest {
  const size = formSize(values);
  const shape = shapeChange(original.shape, values.shapeKind);
  return withoutUndefined({
    name: changed(values.name.trim(), original.name),
    shape,
    width: changed(size.width, original.width),
    height: changed(size.height, original.height),
    depth: changed(Number(values.depth), original.depth),
    locationId: locationChange(original.locationId, values.locationId),
    bedType: classificationChange(original.bedType, values.bedType),
    environment: classificationChange(original.environment, values.environment),
    ...placementChange(original, shape, size)
  });
}
