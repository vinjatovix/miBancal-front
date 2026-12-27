import { describe, expect, it } from 'vitest';

import { mapBedError } from '../../../../src/pages/beds/utils/mapBedError';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';

const FOOTPRINT_CHANGE = { changesFootprint: true };

describe('mapBedError', () => {
  it('explains a 409 caused by crops outside the new shape', () => {
    const error = new ApiError('Conflict', 409, { conflictType: 'bounds' });

    expect(mapBedError(error, FOOTPRINT_CHANGE)).toEqual({
      fieldErrors: { shapeKind: 'bed.form.errors.crops_outside_shape' },
      isConflict: false,
      isHandled: true
    });
  });

  it('blames the environment when the bed lies inside a greenhouse', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'greenhouseEnvironment'
    });

    expect(mapBedError(error).fieldErrors).toEqual({
      environment: 'bed.form.errors.environment_in_greenhouse'
    });
  });

  it('explains a greenhouse wall crossing on the shape', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'structureBoundary'
    });

    expect(mapBedError(error, FOOTPRINT_CHANGE).fieldErrors).toEqual({
      shapeKind: 'bed.form.errors.shape_crosses_greenhouse'
    });
  });

  it('explains a bed overlap on the shape', () => {
    const error = new ApiError('Conflict', 409, { conflictType: 'bedOverlap' });

    expect(mapBedError(error).fieldErrors).toEqual({
      shapeKind: 'bed.form.errors.shape_overlaps_bed'
    });
  });

  it('blames the location when it belongs to somebody else', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'differentOwner'
    });

    expect(mapBedError(error, { changesLocation: true })).toEqual({
      fieldErrors: { locationId: 'bed.form.errors.location_different_owner' },
      isConflict: false,
      isHandled: true
    });
  });

  it('blames the location when the bed type cannot be relocated', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'immovableBedType'
    });

    expect(mapBedError(error, { changesLocation: true })).toEqual({
      fieldErrors: { locationId: 'bed.form.errors.location_immovable_bed' },
      isConflict: false,
      isHandled: true
    });
  });

  it.each([
    ['bedOverlap', 'bed.form.errors.location_overlaps_bed'],
    ['structureBoundary', 'bed.form.errors.location_crosses_greenhouse']
  ])(
    'blames the location for a %s when the bed changes location and shape',
    (conflictType, message) => {
      const error = new ApiError('Conflict', 409, { conflictType });

      expect(
        mapBedError(error, { changesFootprint: true, changesLocation: true })
          .fieldErrors
      ).toEqual({ locationId: message });
    }
  );

  it('still blames the shape for crops outside it when the bed also changes location', () => {
    const error = new ApiError('Conflict', 409, { conflictType: 'bounds' });

    expect(
      mapBedError(error, { changesFootprint: true, changesLocation: true })
        .fieldErrors
    ).toEqual({ shapeKind: 'bed.form.errors.crops_outside_shape' });
  });

  it('leaves a 409 with an unknown cause unhandled, even on a footprint change', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'somethingNew'
    });

    expect(mapBedError(error, FOOTPRINT_CHANGE)).toEqual({
      fieldErrors: {},
      isConflict: false,
      isHandled: false
    });
  });

  it('explains a 409 without cause on a footprint change as an overlap', () => {
    const error = new ApiError('Conflict', 409);

    expect(mapBedError(error, FOOTPRINT_CHANGE).fieldErrors).toEqual({
      shapeKind: 'bed.form.errors.shape_overlaps_bed'
    });
  });

  it('leaves a 409 without cause outside a footprint change unhandled', () => {
    const error = new ApiError('Conflict', 409);

    expect(mapBedError(error)).toEqual({
      fieldErrors: {},
      isConflict: false,
      isHandled: false
    });
  });

  it('treats a concurrent modification as a version conflict', () => {
    const error = new ApiError('Conflict', 409, {
      conflictType: 'concurrentModification'
    });

    expect(mapBedError(error, FOOTPRINT_CHANGE)).toEqual({
      fieldErrors: {},
      isConflict: true,
      isHandled: true
    });
  });

  it.each([
    ['412', new PreconditionFailedError('Stale')],
    ['428', new ApiError('Missing', 428)]
  ])('treats a %s as a version conflict', (_, error) => {
    expect(mapBedError(error, FOOTPRINT_CHANGE)).toEqual({
      fieldErrors: {},
      isConflict: true,
      isHandled: true
    });
  });

  it('maps declared field errors of a 400', () => {
    const error = new ApiError('Invalid', 400, {
      width: 'too big',
      other: 'x'
    });

    expect(mapBedError(error)).toEqual({
      fieldErrors: { width: 'too big' },
      isConflict: false,
      isHandled: true
    });
  });

  it.each(['width', 'height'])(
    'shows a %s error of a round bed on its diameter',
    (serverField) => {
      const error = new ApiError('Invalid', 400, { [serverField]: 'too big' });

      expect(mapBedError(error, { shapeKind: 'circle' })).toEqual({
        fieldErrors: { diameter: 'too big' },
        isConflict: false,
        isHandled: true
      });
    }
  );

  it('shows a shape error of a 400 on the shape selector', () => {
    const error = new ApiError('Invalid', 400, { shape: 'not round' });

    expect(mapBedError(error).fieldErrors).toEqual({ shapeKind: 'not round' });
  });

  it('leaves unknown errors unhandled', () => {
    expect(mapBedError(new Error('boom')).isHandled).toBe(false);
  });
});
