import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MODE_NAMES, type ModeName } from '../../../fixtures/layoutModeNames';
import {
  buildGroundBed,
  buildInteractionGarden,
  PEPPER,
  TOMATO
} from '../../../fixtures/locations/buildInteractionGarden';
import { placeTransplant } from '../../../test-utils/interactionTransplantPage';
import { mousePointer } from '../../../test-utils/layoutCursorPreviewPage';
import {
  chooseBrush,
  dropPlantAt,
  endCatalogDrag,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  selectPepper,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';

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

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
});

const HARVESTED_GARDEN = buildInteractionGarden({
  placedBeds: [
    buildGroundBed([PEPPER, { ...TOMATO, growthStatus: 'harvested' }])
  ]
});
const HARVESTED_TEXT =
  'Tomate Corazón de Buey · Cosechado, sigue ocupando sitio';
const FREE_POINT = { x: 20, y: 220 };
const PEPPER_POINT = { x: 50, y: 50 };

function tomatoCrop(): HTMLElement {
  return namedButton(/^Tomate Corazón de Buey/);
}

function openGarden(mode: ModeName = MODE_NAMES.plants) {
  return openInteractionPage({ layout: HARVESTED_GARDEN, mode });
}

function pointAt(crop: HTMLElement): void {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  fireEvent.pointerEnter(crop, mousePointer());
  act(() => {
    vi.advanceTimersByTime(1000);
  });
}

function hoverText(): string | null {
  return (
    document.querySelector('.location-layout-canvas__crop-tooltip')
      ?.textContent ?? null
  );
}

describe('LocationLayoutPage - pointing at a crop', () => {
  it.each([MODE_NAMES.read, MODE_NAMES.plants])(
    'tells in %s that a harvested crop still takes space',
    async (mode) => {
      await openGarden(mode);

      pointAt(tomatoCrop());

      expect(hoverText()).toBe(HARVESTED_TEXT);
    }
  );

  it('says nothing with the brush', async () => {
    const { user } = await openGarden();
    await chooseBrush(user);

    pointAt(tomatoCrop());

    expect(hoverText()).toBeNull();
  });

  it('says nothing while a transplant is placed', async () => {
    await placeTransplant();

    pointAt(tomatoCrop());

    expect(hoverText()).toBeNull();
  });

  it('tells that a crop just placed is not saved', async () => {
    const { user } = await openGarden();
    await showCatalog(user);
    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt(FREE_POINT, 'plant-2');
    endCatalogDrag('Albahaca');

    pointAt(await screen.findByRole('button', { name: /^Albahaca en/ }));

    expect(hoverText()).toBe('Albahaca · Sin guardar');
  });

  it('goes away with the crop that is deleted', async () => {
    const { user } = await openGarden();
    await selectPepper(user);
    pointAt(pepperCrop());
    expect(hoverText()).toBe('Pimiento');

    pressKey('Delete');

    expect(screen.queryByRole('button', { name: /^Pimiento/ })).toBeNull();
    expect(hoverText()).toBeNull();
  });

  it('goes away when the crop is dragged', async () => {
    const { user } = await openGarden();
    await selectPepper(user);
    pointAt(pepperCrop());

    press(PEPPER_POINT, pepperCrop());
    moveTo({ x: 60, y: 60 }, pepperCrop());
    expect(hoverText()).toBeNull();

    release({ x: 60, y: 60 }, pepperCrop());
    expect(hoverText()).toBeNull();
  });

  it('says nothing about another crop while one is dragged', async () => {
    const { user } = await openGarden();
    await selectPepper(user);
    press(PEPPER_POINT, pepperCrop());
    moveTo({ x: 60, y: 60 }, pepperCrop());

    pointAt(tomatoCrop());

    expect(hoverText()).toBeNull();
  });
});
