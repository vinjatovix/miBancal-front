import { describe, expect, it } from 'vitest';

import type { BedShape } from '../../src/types/Bed/BedShape';
import { buildBed, buildCreateBedRequest } from '../fixtures/beds/buildBed';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from '../fixtures/beds/buildBedShape';
import {
  buildPlacedBed,
  buildUnplacedBed
} from '../fixtures/locations/buildLocationLayout';
import { assertContractRequest, validateSchema } from './openApiContract';

const SHAPE_VARIANTS: readonly (readonly [string, BedShape])[] = [
  ['rectangle', buildRectangleShape()],
  ['circle', buildCircleShape()],
  ['polygon', buildUnknownShape()]
];

function toJson(value: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

describe('Bed schema validation', () => {
  it('validates complete Bed fixture against OpenAPI schema', () => {
    const rawBed = buildBed();
    const bed = JSON.parse(JSON.stringify(rawBed));

    const violations = validateSchema('Bed', bed);

    expect(violations).toEqual([]);
  });

  it('validates legacy Bed fixture with null location and locationId', () => {
    const rawBed = buildBed({ locationId: null, location: null });
    const bed = JSON.parse(JSON.stringify(rawBed));

    const violations = validateSchema('Bed', bed);

    expect(violations).toEqual([]);
  });

  it('rejects Bed without name', () => {
    const rawBed = buildBed();
    const bed = JSON.parse(JSON.stringify(rawBed));
    delete bed.name;

    const violations = validateSchema('Bed', bed);

    expect(violations).not.toEqual([]);
  });

  it('rejects Bed with non-positive width dimension', () => {
    const rawBed = buildBed({ width: 0 });
    const bed = JSON.parse(JSON.stringify(rawBed));

    const violations = validateSchema('Bed', bed);

    expect(violations).not.toEqual([]);
  });

  it('rejects Bed with negative depth dimension', () => {
    const rawBed = buildBed({ depth: -15 });
    const bed = JSON.parse(JSON.stringify(rawBed));

    const violations = validateSchema('Bed', bed);

    expect(violations).not.toEqual([]);
  });
});

describe('CreateBed schema and request contract validation', () => {
  it('validates CreateBed fixture against OpenAPI schema', () => {
    const payload = buildCreateBedRequest();

    const violations = validateSchema('CreateBed', payload);

    expect(violations).toEqual([]);
  });

  it('accepts CreateBed request body in POST /api/v1/beds contract', async () => {
    const payload = buildCreateBedRequest();

    const assertion = assertContractRequest({
      path: '/api/v1/beds',
      method: 'POST',
      body: payload
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('rejects CreateBed request when locationId is missing', () => {
    const payload: Record<string, unknown> = { ...buildCreateBedRequest() };
    delete payload.locationId;

    const violations = validateSchema('CreateBed', payload);

    expect(violations).not.toEqual([]);
  });

  it('rejects CreateBed request when dimensions are non-positive', () => {
    const payload = buildCreateBedRequest({ height: 0 });

    const violations = validateSchema('CreateBed', payload);

    expect(violations).not.toEqual([]);
  });
});

describe('Bed shape variants in responses', () => {
  it.each(SHAPE_VARIANTS)(
    'accepts a Bed with a %s shape',
    (expectedKind, shape) => {
      const bed = toJson(buildBed({ shape }));

      expect((bed.shape as BedShape).kind).toBe(expectedKind);
      expect(validateSchema('Bed', bed)).toEqual([]);
    }
  );

  it.each(SHAPE_VARIANTS)(
    'accepts a PlacedBedSummary with a %s shape',
    (expectedKind, shape) => {
      const bed = toJson(buildPlacedBed({ shape, bedType: 'seedbed' }));

      expect((bed.shape as BedShape).kind).toBe(expectedKind);
      expect(validateSchema('PlacedBedSummary', bed)).toEqual([]);
    }
  );

  it.each(SHAPE_VARIANTS)(
    'accepts an UnplacedBedSummary with a %s shape',
    (expectedKind, shape) => {
      const bed = toJson(buildUnplacedBed({ shape }));

      expect((bed.shape as BedShape).kind).toBe(expectedKind);
      expect(validateSchema('UnplacedBedSummary', bed)).toEqual([]);
    }
  );

  it('rejects a Bed without shape', () => {
    const bed = toJson(buildBed());
    delete bed.shape;

    expect(validateSchema('Bed', bed)).not.toEqual([]);
  });
});

describe('Bed shape in requests', () => {
  it.each([
    ['rectangle', buildCreateBedRequest()],
    [
      'circle',
      buildCreateBedRequest({
        shape: { kind: 'circle' },
        width: 60,
        height: 60
      })
    ]
  ])('accepts a CreateBed with a %s shape', (expectedKind, payload) => {
    expect(payload.shape?.kind).toBe(expectedKind);
    expect(validateSchema('CreateBed', payload)).toEqual([]);
  });

  it('accepts an UpdateBed that changes shape, size and placement', () => {
    const patch = {
      shape: { kind: 'circle' },
      width: 60,
      height: 60,
      position: { x: 100, y: 120 },
      rotation: 0
    };

    expect(validateSchema('UpdateBed', patch)).toEqual([]);
  });

  it.each([
    ['an unknown kind', { kind: 'polygon' }],
    ['extra properties', { kind: 'circle', radius: 1 }]
  ])('rejects a request shape with %s', (_, shape) => {
    const create = { ...buildCreateBedRequest(), shape };

    expect(validateSchema('CreateBed', create)).not.toEqual([]);
    expect(validateSchema('UpdateBed', { shape })).not.toEqual([]);
  });
});
