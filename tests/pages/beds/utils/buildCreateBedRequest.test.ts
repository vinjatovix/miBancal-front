import { describe, expect, it } from 'vitest';

import { buildCreateBedRequest } from '../../../../src/pages/beds/utils/buildCreateBedRequest';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

describe('buildCreateBedRequest', () => {
  it('omits bed type and environment when they are not stated', () => {
    const request = buildCreateBedRequest(buildBedFormData(), BED_ID);

    expect(request).not.toHaveProperty('bedType');
    expect(request).not.toHaveProperty('environment');
  });

  it('includes the chosen bed type and environment', () => {
    const request = buildCreateBedRequest(
      buildBedFormData({ bedType: 'seedbed', environment: 'greenhouse' }),
      BED_ID
    );

    expect(request.bedType).toBe('seedbed');
    expect(request.environment).toBe('greenhouse');
  });

  it('sends a rectangle shape and trimmed values when the shape is untouched', () => {
    const request = buildCreateBedRequest(
      buildBedFormData({ name: '  Bancal Sur  ', locationId: ' loc-1 ' }),
      BED_ID
    );

    expect(request).toEqual({
      id: BED_ID,
      name: 'Bancal Sur',
      width: 120,
      height: 240,
      depth: 30,
      locationId: 'loc-1',
      shape: { kind: 'rectangle' }
    });
  });

  it('sends a round shape with the diameter as width and height', () => {
    const request = buildCreateBedRequest(
      buildBedFormData({ shapeKind: 'circle', diameter: '60' }),
      BED_ID
    );

    expect(request.shape).toEqual({ kind: 'circle' });
    expect(request.width).toBe(60);
    expect(request.height).toBe(60);
  });
});
