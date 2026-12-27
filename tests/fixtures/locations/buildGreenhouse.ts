import type {
  CreateGreenhouseRequest,
  Greenhouse,
  GreenhouseSummary
} from '../../../src/types/Greenhouse/Greenhouse';

export const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';
export const GREENHOUSE_LOCATION_ID = '11111111-1111-4111-8111-111111111111';

export function buildGreenhouseSummary(
  overrides: Partial<GreenhouseSummary> = {}
): GreenhouseSummary {
  return {
    id: GREENHOUSE_ID,
    name: 'Invernadero norte',
    width: 600,
    height: 300,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0,
    version: 1,
    ...overrides
  };
}

export function buildGreenhouse(
  overrides: Partial<Greenhouse> = {}
): Greenhouse {
  return {
    id: GREENHOUSE_ID,
    locationId: GREENHOUSE_LOCATION_ID,
    name: 'Invernadero norte',
    width: 600,
    height: 300,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
    version: 1,
    ...overrides
  };
}

export function buildCreateGreenhouseRequest(
  overrides: Partial<CreateGreenhouseRequest> = {}
): CreateGreenhouseRequest {
  return {
    id: GREENHOUSE_ID,
    name: 'Invernadero norte',
    width: 600,
    height: 300,
    position: { x: 0, y: 0 },
    rotation: 0,
    ...overrides
  };
}
