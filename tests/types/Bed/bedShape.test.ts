import { describe, expect, it } from 'vitest';

import {
  isKnownBedShapeKind,
  toBedShapeInput
} from '../../../src/types/Bed/BedShape';

describe('isKnownBedShapeKind', () => {
  it.each(['rectangle', 'circle'])('accepts %s', (kind) => {
    expect(isKnownBedShapeKind(kind)).toBe(true);
  });

  it.each(['polygon', ''])('rejects %j', (kind) => {
    expect(isKnownBedShapeKind(kind)).toBe(false);
  });
});

describe('toBedShapeInput', () => {
  it('builds a closed circle input with only the kind', () => {
    const input = toBedShapeInput('circle');

    expect(input).toEqual({ kind: 'circle' });
    expect(Object.keys(input)).toEqual(['kind']);
  });

  it('builds a closed rectangle input', () => {
    expect(toBedShapeInput('rectangle')).toEqual({ kind: 'rectangle' });
  });
});
