import { describe, expect, it } from 'vitest';

import {
  buildCreateLocationRequest,
  buildLocation,
  buildLocationWithoutCoordinates
} from '../fixtures/locations/buildLocation';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildLocationLayoutWithoutNorth,
  buildPlacedBed,
  buildUnplacedBed
} from '../fixtures/locations/buildLocationLayout';
import { buildGreenhouseSummary } from '../fixtures/locations/buildGreenhouse';
import { listLocationsResponse } from '../fixtures/locations/listLocations';
import {
  assertContractRequest,
  assertContractResponse,
  validateSchema
} from './openApiContract';

describe('listed locations conform to Location schema', () => {
  it.each(listLocationsResponse.data)('location $name', (location) => {
    expect(validateSchema('Location', location)).toEqual([]);
  });

  it('buildLocation factory conforms to Location', () => {
    expect(validateSchema('Location', buildLocation())).toEqual([]);
  });

  it('rejects a location without name (required field)', () => {
    const withoutName: Record<string, unknown> = { ...buildLocation() };
    delete withoutName.name;

    expect(validateSchema('Location', withoutName)).not.toEqual([]);
  });

  it('accepts a location without latitude or longitude (optional fields)', () => {
    const withoutCoords: Record<string, unknown> = { ...buildLocation() };
    delete withoutCoords.latitude;
    delete withoutCoords.longitude;

    expect(validateSchema('Location', withoutCoords)).toEqual([]);
  });

  it('accepts a location without coordinates nor north angle keys', () => {
    expect(
      validateSchema('Location', buildLocationWithoutCoordinates())
    ).toEqual([]);
  });
});

describe('creation requests conform to CreateLocation', () => {
  it('accepts complete factory payload', async () => {
    const payload = buildCreateLocationRequest();

    const assertion = assertContractRequest({
      path: '/api/v1/locations',
      method: 'POST',
      body: payload
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('accepts creation without coordinates', async () => {
    const payload = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Huerto'
    };

    const assertion = assertContractRequest({
      path: '/api/v1/locations',
      method: 'POST',
      body: payload
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('rejects latitude out of range (-90 to 90)', async () => {
    const payload = buildCreateLocationRequest({ latitude: 95.0 });

    const assertion = assertContractRequest({
      path: '/api/v1/locations',
      method: 'POST',
      body: payload
    });

    await expect(assertion).rejects.toThrow();
  });

  it('rejects longitude out of range (-180 to 180)', async () => {
    const payload = buildCreateLocationRequest({ longitude: -185.0 });

    const assertion = assertContractRequest({
      path: '/api/v1/locations',
      method: 'POST',
      body: payload
    });

    await expect(assertion).rejects.toThrow();
  });

  it('rejects obsolete legacy fields', async () => {
    const withLegacy = {
      ...buildCreateLocationRequest(),
      postalCode: '28013'
    };

    const assertion = assertContractRequest({
      path: '/api/v1/locations',
      method: 'POST',
      body: withLegacy
    });

    await expect(assertion).rejects.toThrow();
  });
});

describe('update requests conform to UpdateLocation', () => {
  it('accepts empty body no-op', async () => {
    const assertion = assertContractRequest({
      path: '/api/v1/locations/11111111-1111-4111-8111-111111111111',
      method: 'PATCH',
      headers: { 'If-Match': '"1"' },
      body: {}
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('accepts updating name and coordinates', async () => {
    const payload = {
      name: 'Huerto nuevo',
      latitude: 37.3891,
      longitude: -5.9845
    };

    const assertion = assertContractRequest({
      path: '/api/v1/locations/11111111-1111-4111-8111-111111111111',
      method: 'PATCH',
      headers: { 'If-Match': '"1"' },
      body: payload
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('rejects null name', async () => {
    const payload = { name: null };

    const assertion = assertContractRequest({
      path: '/api/v1/locations/11111111-1111-4111-8111-111111111111',
      method: 'PATCH',
      headers: { 'If-Match': '"1"' },
      body: payload
    });

    await expect(assertion).rejects.toThrow();
  });

  it('rejects obsolete legacy fields', async () => {
    const payload = { country: 'España' };

    const assertion = assertContractRequest({
      path: '/api/v1/locations/11111111-1111-4111-8111-111111111111',
      method: 'PATCH',
      headers: { 'If-Match': '"1"' },
      body: payload
    });

    await expect(assertion).rejects.toThrow();
  });
});

const LAYOUT_PATH =
  '/api/v1/locations/11111111-1111-4111-8111-111111111111/layout';

function assertLayoutResponse(body: unknown): Promise<void> {
  return assertContractResponse({
    method: 'GET',
    path: LAYOUT_PATH,
    status: 200,
    contentType: 'application/json',
    headers: { ETag: '"3-12"' },
    body
  });
}

describe('layout crops conform to LayoutCrop', () => {
  it('accepts the factory crop with its entry day', () => {
    expect(validateSchema('LayoutCrop', buildLayoutCrop())).toEqual([]);
  });

  it('rejects a crop without entry day (required field)', () => {
    const withoutEnteredAt: Record<string, unknown> = { ...buildLayoutCrop() };
    delete withoutEnteredAt.enteredAt;

    expect(validateSchema('LayoutCrop', withoutEnteredAt)).not.toEqual([]);
  });

  it('accepts a crop with its seed lot and hole', () => {
    const crop = buildLayoutCrop({
      seedLotId: '66666666-6666-4666-8666-666666666661',
      holeId: '77777777-7777-4777-8777-777777777771'
    });

    expect(validateSchema('LayoutCrop', crop)).toEqual([]);
  });
});

describe('location layout responses conform to LocationLayoutResponse', () => {
  it('accepts placed beds with and without crops and an unplaced bed', async () => {
    const { id, plantId, growthStatus, version, enteredAt } = buildLayoutCrop({
      id: '44444444-4444-4444-8444-444444444442',
      growthStatus: 'seeded'
    });
    const cropWithoutPosition = {
      id,
      plantId,
      growthStatus,
      version,
      enteredAt
    };
    const layout = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({ crops: [buildLayoutCrop(), cropWithoutPosition] }),
        buildPlacedBed({
          id: '22222222-2222-4222-8222-222222222222',
          crops: []
        })
      ],
      unplacedBeds: [buildUnplacedBed()]
    });

    await expect(assertLayoutResponse(layout)).resolves.toBeUndefined();
  });

  it('accepts a layout whose location has a version and no north angle', async () => {
    const layout = buildLocationLayoutWithoutNorth();

    expect(layout.location).not.toHaveProperty('northAngle');
    await expect(assertLayoutResponse(layout)).resolves.toBeUndefined();
  });

  it('rejects a layout whose location has no version', async () => {
    const layout = buildLocationLayout();
    const location: Record<string, unknown> = { ...layout.location };
    delete location.version;

    await expect(assertLayoutResponse({ ...layout, location })).rejects.toThrow(
      /version/
    );
  });

  it('rejects a layout crop with a property the contract does not declare', async () => {
    const cropWithBedId = { ...buildLayoutCrop(), bedId: buildPlacedBed().id };
    const layout = buildLocationLayout({
      placedBeds: [buildPlacedBed({ crops: [cropWithBedId] })]
    });

    await expect(assertLayoutResponse(layout)).rejects.toThrow(/bedId/);
  });
});

describe('greenhouses and bed environments in the layout', () => {
  it('accepts a placed and an unplaced greenhouse and beds with and without environment', async () => {
    const layout = buildLocationLayout({
      placedBeds: [buildPlacedBed({ environment: 'greenhouse' })],
      unplacedBeds: [buildUnplacedBed()],
      greenhouses: [
        buildGreenhouseSummary(),
        buildGreenhouseSummary({
          id: '66666666-6666-4666-8666-666666666662',
          name: 'Invernadero sur',
          position: null
        })
      ]
    });

    expect(
      layout.greenhouses.filter((item) => item.position === null)
    ).toHaveLength(1);
    expect(layout.unplacedBeds[0]).not.toHaveProperty('environment');
    await expect(assertLayoutResponse(layout)).resolves.toBeUndefined();
  });

  it('rejects a layout without the greenhouses list', async () => {
    const layout: Record<string, unknown> = { ...buildLocationLayout() };
    delete layout.greenhouses;

    await expect(assertLayoutResponse(layout)).rejects.toThrow(/greenhouses/);
  });
});

describe('layout updates conform to UpdateLocationLayout', () => {
  const BODY = {
    beds: [
      { id: buildPlacedBed().id, position: { x: 320, y: 140 }, rotation: 90 }
    ],
    greenhouses: [
      { id: buildGreenhouseSummary().id, position: { x: 300, y: 100 } }
    ]
  };

  it('accepts beds and greenhouses with and without rotation', async () => {
    expect(validateSchema('UpdateLocationLayout', BODY)).toEqual([]);
    await expect(
      assertContractRequest({
        path: LAYOUT_PATH,
        method: 'PATCH',
        headers: { 'If-Match': '"3-12"' },
        body: BODY
      })
    ).resolves.toBeUndefined();
  });

  it('accepts the 200 response with the whole layout', async () => {
    const assertion = assertContractResponse({
      method: 'PATCH',
      path: LAYOUT_PATH,
      status: 200,
      contentType: 'application/json',
      headers: { ETag: '"4-12"' },
      body: buildLocationLayout({ greenhouses: [buildGreenhouseSummary()] })
    });

    await expect(assertion).resolves.toBeUndefined();
  });

  it('accepts a structureBoundary LayoutConflictError', () => {
    const body = {
      message: 'Layout conflict',
      errors: {
        conflictType: 'structureBoundary',
        bedId: buildPlacedBed().id,
        greenhouseId: buildGreenhouseSummary().id
      }
    };

    expect(validateSchema('LayoutConflictError', body)).toEqual([]);
  });
});
