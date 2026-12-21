import { describe, expect, it } from 'vitest';
import { parseSpatialConflict } from '../../../src/shared/errors/spatialConflict';

describe('parseSpatialConflict', () => {
  it.each(['bounds', 'internal', 'existing', 'concurrentModification'])(
    'maps conflictType %s to its cause',
    (conflictType) => {
      expect(parseSpatialConflict({ conflictType }).cause).toBe(conflictType);
    }
  );

  it.each([
    ['absent', {}],
    ['empty', { conflictType: '' }],
    ['unknown', { conflictType: 'foo' }]
  ])('maps a %s conflictType to general', (_label, errors) => {
    expect(parseSpatialConflict(errors).cause).toBe('general');
  });

  it('returns a general conflict without errors', () => {
    expect(parseSpatialConflict(undefined)).toEqual({
      cause: 'general',
      samePosition: false
    });
  });

  it.each([
    ['3', 3],
    ['0', 0],
    ['-1', undefined],
    ['1.5', undefined],
    ['a', undefined],
    ['', undefined]
  ])('reads index %j as %j', (value, expected) => {
    const conflict = parseSpatialConflict({
      itemIndex: value,
      collidingWithIndex: value
    });

    expect(conflict.itemIndex).toBe(expected);
    expect(conflict.collidingWithIndex).toBe(expected);
  });

  it.each([
    ['7.5cm', 7.5],
    ['15.00cm', 15],
    ['10cm', 10],
    ['7.5', undefined],
    ['7.5abc', undefined],
    ['cm', undefined]
  ])('reads distance %j as %j', (value, expected) => {
    const conflict = parseSpatialConflict({
      distance: value,
      minRequired: value
    });

    expect(conflict.distanceCm).toBe(expected);
    expect(conflict.minRequiredCm).toBe(expected);
  });

  it.each([
    ['120x80', { width: 120, height: 80 }],
    ['120.5x80.25', { width: 120.5, height: 80.25 }],
    ['120X80', undefined],
    ['120x', undefined]
  ])('reads bedBounds %j', (value, expected) => {
    expect(parseSpatialConflict({ bedBounds: value }).bedBoundsCm).toEqual(
      expected
    );
  });

  it.each([
    ['onePerPosition', true],
    ['other', false],
    [undefined, false]
  ])('reads rule %j as samePosition %j', (rule, expected) => {
    const errors: Record<string, string> = rule === undefined ? {} : { rule };

    expect(parseSpatialConflict(errors).samePosition).toBe(expected);
  });

  it('reads non-empty bed and colliding crop ids', () => {
    expect(
      parseSpatialConflict({ bedId: 'bed-1', collidingWithCropId: 'crop-1' })
    ).toMatchObject({ bedId: 'bed-1', collidingWithCropId: 'crop-1' });
  });

  it('drops empty bed and colliding crop ids', () => {
    const conflict = parseSpatialConflict({
      bedId: '',
      collidingWithCropId: ''
    });

    expect(conflict.bedId).toBeUndefined();
    expect(conflict.collidingWithCropId).toBeUndefined();
  });

  it('ignores unknown keys and unused documented keys', () => {
    expect(
      parseSpatialConflict({
        conflictType: 'bounds',
        cropId: 'crop-1',
        coordinates: '(50, 50)',
        extra: 'value'
      })
    ).toEqual({ cause: 'bounds', cropId: 'crop-1', samePosition: false });
  });

  it('reads the offending crop id', () => {
    expect(parseSpatialConflict({ cropId: 'crop-7' }).cropId).toBe('crop-7');
  });

  it('ignores an empty crop id', () => {
    expect(parseSpatialConflict({ cropId: '' }).cropId).toBeUndefined();
  });
});
