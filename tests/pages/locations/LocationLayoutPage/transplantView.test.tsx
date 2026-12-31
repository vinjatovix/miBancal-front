import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildPlacedBed } from '../../../fixtures/locations/buildLocationLayout';
import type { PlacedBedSummary } from '../../../../src/types/Location/LocationLayout';
import { placeTransplant } from '../../../test-utils/interactionTransplantPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

const FIT_BUTTON = 'Centrar y restablecer el zoom';
const HALF_DIAGONAL = 100 * Math.SQRT1_2;

const FAR_BED = {
  id: '22222222-2222-4222-8222-222222222229',
  name: 'Bancal lejano',
  width: 100,
  height: 100,
  position: { x: 600, y: 400 },
  rotation: 0
} as const;

const EDGES_OF_FAR_BED = [
  { x: 600, y: 450 },
  { x: 700, y: 450 },
  { x: 650, y: 400 },
  { x: 650, y: 500 }
];

const CORNERS_AT_45_DEGREES = [
  { x: 650 - HALF_DIAGONAL, y: 450 },
  { x: 650 + HALF_DIAGONAL, y: 450 },
  { x: 650, y: 450 - HALF_DIAGONAL },
  { x: 650, y: 450 + HALF_DIAGONAL }
];

type Page = Awaited<ReturnType<typeof placeTransplant>>;

interface MapPoint {
  readonly x: number;
  readonly y: number;
}

function planTransform(): string {
  return (
    layoutCanvas()
      .querySelector('g[transform*="scale("]')
      ?.getAttribute('transform') ?? ''
  );
}

function isOnScreen({ x, y }: MapPoint): boolean {
  const [left, top, width, height] = (
    layoutCanvas().getAttribute('viewBox') ?? ''
  )
    .split(' ')
    .map(Number);
  const [panX, panY, centerX, centerY, zoom] = [
    ...planTransform().matchAll(/-?\d+(?:\.\d+)?/g)
  ].map(Number);
  const screenX = panX + centerX + zoom * (x - centerX);
  const screenY = panY + centerY + zoom * (y - centerY);
  return (
    screenX >= left &&
    screenX <= left + width &&
    screenY >= top &&
    screenY <= top + height
  );
}

function placeInFarBed(overrides: Partial<PlacedBedSummary> = {}) {
  return placeTransplant(undefined, {
    source: /^Pimiento/,
    destination: /^Bancal lejano/,
    layout: buildInteractionGarden({
      placedBeds: [
        buildGroundBed(),
        buildPlacedBed({ ...FAR_BED, ...overrides })
      ]
    })
  });
}

describe('LocationLayoutPage - view while placing a transplant', () => {
  it.each([
    ['round', { shape: { kind: 'circle' } }, EDGES_OF_FAR_BED],
    ['turned 45 degrees', { rotation: 45 }, CORNERS_AT_45_DEGREES]
  ] as const)(
    'shows the whole contour of a %s destination',
    async (_label, overrides, contour) => {
      await placeInFarBed(overrides);

      expect(contour.map(isOnScreen)).toEqual([true, true, true, true]);
      expect(isOnScreen({ x: 0, y: 0 })).toBe(false);
    }
  );

  it.each([
    ['the F key', (page: Page) => page.user.keyboard('f')],
    ['the fit button', (page: Page) => page.user.click(namedButton(FIT_BUTTON))]
  ])('returns to the destination with %s', async (_label, fit) => {
    const page = await placeInFarBed();
    const framed = planTransform();
    await page.user.click(namedButton('Alejar'));
    expect(planTransform()).not.toBe(framed);

    await fit(page);

    expect(planTransform()).toBe(framed);
  });

  it('goes back to the view before the placement on cancel', async () => {
    const page = await placeInFarBed();
    const framed = planTransform();

    await page.user.click(
      within(
        screen.getByRole('toolbar', {
          name: 'Colocar el trasplante en Bancal lejano'
        })
      ).getByRole('button', { name: 'Cancelar' })
    );

    expect(planTransform()).not.toBe(framed);
    expect(isOnScreen({ x: 0, y: 0 })).toBe(true);
  });
});
