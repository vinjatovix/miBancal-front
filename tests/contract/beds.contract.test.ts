import { describe, expect, it } from 'vitest';

import { buildCreateBedRequest as toCreateBedRequest } from '../../src/pages/beds/utils/buildCreateBedRequest';
import type { BedShape } from '../../src/types/Bed/BedShape';
import {
  BED_COPY_CONFLICT_ERRORS,
  buildBedCopyConflictBody,
  buildCopiedBeds,
  buildCopyBedRequest,
  buildCopyItems,
  copyIdAt,
  DUPLICATION_SOURCE_ID
} from '../fixtures/beds/bedDuplication';
import { buildBed, buildCreateBedRequest } from '../fixtures/beds/buildBed';
import { buildBedFormData } from '../fixtures/beds/buildBedFormData';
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

  it.each([
    [
      'a round pot',
      buildBedFormData({
        bedType: 'container',
        shapeKind: 'circle',
        width: '',
        height: '',
        diameter: '40',
        depth: '35'
      })
    ],
    [
      'a planter',
      buildBedFormData({
        bedType: 'container',
        shapeKind: 'rectangle',
        width: '80',
        height: '20',
        depth: '20'
      })
    ],
    [
      'a seedbed',
      buildBedFormData({
        bedType: 'seedbed',
        shapeKind: 'rectangle',
        width: '40',
        height: '30',
        depth: '8'
      })
    ]
  ])(
    'accepts the CreateBed the form sends for %s without a position',
    (_, form) => {
      const payload = toCreateBedRequest(
        form,
        '9b2f8c1e-4d3a-4f6b-8e7c-1a2b3c4d5e6f'
      );

      expect(payload).not.toHaveProperty('position');
      expect(validateSchema('CreateBed', toJson(payload))).toEqual([]);
    }
  );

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

describe('Bed copies contract', () => {
  it.each([1, 20])('accepts a CopyBed request with %i copies', (count) => {
    const request = buildCopyBedRequest({ copies: buildCopyItems(count) });

    expect(validateSchema('CopyBed', toJson(request))).toEqual([]);
  });

  it.each([true, false])(
    'accepts a CopyBed request with includeCrops %s',
    (includeCrops) => {
      const request = buildCopyBedRequest({ includeCrops });

      expect(validateSchema('CopyBed', toJson(request))).toEqual([]);
    }
  );

  it('accepts a CopyBed request that confirms the copied sowings', () => {
    const request = buildCopyBedRequest({ includeCrops: true, sownHere: true });

    expect(validateSchema('CopyBed', toJson(request))).toEqual([]);
  });

  it.each([0, 21])('rejects a CopyBed request with %i copies', (count) => {
    const request = buildCopyBedRequest({ copies: buildCopyItems(count) });

    expect(validateSchema('CopyBed', toJson(request))).not.toEqual([]);
  });

  it('rejects a CopyBed request with an extra property', () => {
    const request = { ...toJson(buildCopyBedRequest()), rotation: 90 };

    expect(validateSchema('CopyBed', request)).not.toEqual([]);
  });

  it('accepts the CopyBed request body in POST /api/v1/beds/{id}/copies', async () => {
    const assertion = assertContractRequest({
      path: `/api/v1/beds/${DUPLICATION_SOURCE_ID}/copies`,
      method: 'POST',
      body: toJson(buildCopyBedRequest({ includeCrops: true }))
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it.each(Object.entries(BED_COPY_CONFLICT_ERRORS))(
    'accepts the %s conflict body as a BedCopyConflictError',
    (_variant, errors) => {
      const body = buildBedCopyConflictBody(errors);

      expect(validateSchema('BedCopyConflictError', toJson(body))).toEqual([]);
    }
  );

  it('accepts each copied bed of the response as a Bed', () => {
    const beds = buildCopiedBeds([copyIdAt(0), copyIdAt(1)]);

    for (const bed of beds) {
      expect(validateSchema('Bed', toJson(bed))).toEqual([]);
    }
  });
});

describe('Greenhouse conflicts of bed writes', () => {
  const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';

  it.each(['structureBoundary', 'greenhouseEnvironment'])(
    'accepts a PATCH /beds/{id} %s conflict with the greenhouse',
    (conflictType) => {
      const body = {
        message: 'Bed conflict',
        errors: { conflictType, greenhouseId: GREENHOUSE_ID }
      };

      expect(validateSchema('BedUpdateConflictError', body)).toEqual([]);
    }
  );

  it('accepts a structureBoundary copy conflict with its copy index and greenhouse', () => {
    const body = buildBedCopyConflictBody({
      conflictType: 'structureBoundary',
      bedId: copyIdAt(1),
      copyIndex: '1',
      greenhouseId: GREENHOUSE_ID
    });

    expect(validateSchema('BedCopyConflictError', toJson(body))).toEqual([]);
  });
});
