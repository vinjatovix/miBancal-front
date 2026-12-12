import { describe, expect, it } from 'vitest';

import {
  formShapeKind,
  formSize
} from '../../../../src/pages/beds/utils/bedFormShape';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

describe('bedFormShape', () => {
  it('reads a round size from the diameter', () => {
    expect(
      formSize(buildBedFormData({ shapeKind: 'circle', diameter: '80' }))
    ).toEqual({ width: 80, height: 80 });
  });

  it.each([
    ['rectangle', 'rectangle'],
    ['circle', 'circle'],
    ['unknown', 'rectangle']
  ] as const)('sends the %s form shape as %s', (shapeKind, expected) => {
    expect(formShapeKind(buildBedFormData({ shapeKind }))).toBe(expected);
  });
});
