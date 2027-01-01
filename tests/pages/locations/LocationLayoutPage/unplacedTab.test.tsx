import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden,
  GARDEN_IDS,
  PEPPER,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  chooseBrush,
  endCatalogDrag,
  goToMode,
  namedButton,
  openInteractionPage,
  pepperCrop,
  restoreLayoutPage,
  showCatalog,
  showUnplacedCrops,
  startCatalogDrag,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  markedCount,
  markUnplaced,
  BED_NAMES,
  PATTERN_NAMES,
  redoButton,
  undoButton,
  unplacedCount
} from '../../../test-utils/placeManyPage';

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

const SELECTED = 'aria-selected';
const CATALOG = 'Catálogo';
const FREE_POINT = { x: 90, y: 220 };
const THREE_UNPLACED = buildInteractionGarden({
  placedBeds: [
    buildUnplacedGround([PLACED_PEPPER, ...GROUND_UNPLACED.slice(0, 3)])
  ]
});
const ONE_UNPLACED = buildInteractionGarden({
  placedBeds: [buildGroundBed([PEPPER, UNPLACED_BASIL])]
});
const ALL_PLACED = buildInteractionGarden({
  placedBeds: [buildGroundBed([PEPPER])]
});

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

function tabNames(): readonly (string | null)[] {
  return screen
    .queryAllByRole('tab', { name: /^(Catálogo|Sin sitio)/ })
    .map((tab) => tab.textContent);
}

function unplacedTab(count: number): HTMLElement {
  return screen.getByRole('tab', { name: `Sin sitio ${count}` });
}

function catalogTab(): HTMLElement {
  return screen.getByRole('tab', { name: CATALOG });
}

async function placeOnlyCrop(user: User): Promise<void> {
  await showUnplacedCrops(user);
  await user.click(namedButton('Seleccionar Albahaca'));
  await user.click(namedButton(PATTERN_NAMES.individual));
  tapAt(FREE_POINT);
}

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

describe('LocationLayoutPage - tab of the unplaced crops', () => {
  it('counts them in a second tab and opens the catalog', async () => {
    await openInteractionPage({ layout: THREE_UNPLACED });

    expect(tabNames()).toEqual([CATALOG, 'Sin sitio 3']);
    expect(catalogTab()).toHaveAttribute(SELECTED, 'true');
    expect(screen.getByRole('searchbox')).toBeVisible();
    expect(unplacedCount()).toBe(0);
  });

  it('shows the catalog without tabs when every crop has a place', async () => {
    await openInteractionPage({ layout: ALL_PLACED });

    expect(tabNames()).toEqual([]);
    expect(screen.getByRole('searchbox')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Catálogo botánico' }).parentElement
    ).not.toHaveClass('sr-only');
  });

  it('opens with the right arrow', async () => {
    const { user } = await openInteractionPage({ layout: THREE_UNPLACED });
    catalogTab().focus();

    await user.keyboard('{ArrowRight}');

    expect(unplacedTab(3)).toHaveAttribute(SELECTED, 'true');
    expect(unplacedTab(3)).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'Sin sitio 3' })).toBeVisible();
    expect(unplacedCount()).toBe(3);
  });

  it('keeps the list and the count when a crop is marked', async () => {
    const page = await openInteractionPage({ layout: THREE_UNPLACED });

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(markedCount()).toBe(1);
    expect(unplacedCount()).toBe(3);
    expect(unplacedTab(3)).toHaveAttribute(SELECTED, 'true');
  });

  it('keeps the marks through the catalog until a plant is chosen', async () => {
    const page = await openInteractionPage({ layout: THREE_UNPLACED });
    await markUnplaced(page, BED_NAMES.ground, 1);

    await showCatalog(page.user);
    await showUnplacedCrops(page.user);
    expect(markedCount()).toBe(1);
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    await page.user.click(namedButton('Cambiar planta'));
    await showUnplacedCrops(page.user);
    expect(markedCount()).toBe(0);
  });

  it('comes back after the selection of a crop is cleared', async () => {
    const { user } = await openInteractionPage({ layout: THREE_UNPLACED });
    await showUnplacedCrops(user);

    await user.click(pepperCrop());
    expect(tabNames()).toEqual([]);
    await user.click(namedButton(/^Limpiar/));

    expect(unplacedTab(3)).toHaveAttribute(SELECTED, 'true');
  });

  it('goes away with the last crop and comes back open when it is undone', async () => {
    const { user } = await openInteractionPage({ layout: ONE_UNPLACED });

    await placeOnlyCrop(user);
    expect(tabNames()).toEqual([]);
    expect(screen.getByRole('searchbox')).toBeVisible();

    await user.click(undoButton());
    expect(unplacedTab(1)).toHaveAttribute(SELECTED, 'true');

    await user.click(redoButton());
    expect(tabNames()).toEqual([]);
  });

  it('comes back closed when the catalog was used before undoing', async () => {
    const { user } = await openInteractionPage({ layout: ONE_UNPLACED });
    await placeOnlyCrop(user);

    await user.type(screen.getByRole('searchbox'), 'ajo');
    await user.click(undoButton());

    expect(unplacedTab(1)).toHaveAttribute(SELECTED, 'false');
    expect(catalogTab()).toHaveAttribute(SELECTED, 'true');
    expect(screen.getByRole('searchbox')).toHaveValue('ajo');
  });

  it.each([
    [
      'chosen',
      () => {
        fireEvent.click(namedButton('Sembrar Albahaca'));
        pressKey('Escape');
      }
    ],
    [
      'dragged',
      () => {
        startCatalogDrag('Albahaca', 'plant-2');
        endCatalogDrag('Albahaca');
      }
    ]
  ])(
    'comes back closed when a plant was %s without focusing the catalog',
    async (_way, usePlant) => {
      const { user } = await openInteractionPage({ layout: ONE_UNPLACED });
      await showCatalog(user);
      await placeOnlyCrop(user);

      usePlant();
      await user.click(undoButton());

      expect(unplacedTab(1)).toHaveAttribute(SELECTED, 'false');
      expect(catalogTab()).toHaveAttribute(SELECTED, 'true');
    }
  );

  it('does not take the search away when a refresh brings the first crop', async () => {
    const { user, refresh } = await openInteractionPage({ layout: ALL_PLACED });
    await user.type(screen.getByRole('searchbox'), 'ajo');

    await refresh(ONE_UNPLACED);

    expect(tabNames()).toEqual([CATALOG, 'Sin sitio 1']);
    expect(catalogTab()).toHaveAttribute(SELECTED, 'true');
    expect(screen.getByRole('searchbox')).toHaveFocus();
    expect(screen.getByRole('searchbox')).toHaveValue('ajo');
  });

  it('goes away when a refresh brings every crop placed', async () => {
    const { user, refresh } = await openInteractionPage({
      layout: ONE_UNPLACED
    });
    await showUnplacedCrops(user);

    await refresh(ALL_PLACED);

    expect(tabNames()).toEqual([]);
    expect(screen.getByRole('searchbox')).toBeVisible();
  });

  it('starts again in the catalog after leaving the mode', async () => {
    const { user } = await openInteractionPage({ layout: THREE_UNPLACED });
    await showUnplacedCrops(user);

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);

    expect(catalogTab()).toHaveAttribute(SELECTED, 'true');
  });

  it('keeps marked the crop that a stroke leaves without a place', async () => {
    const page = await openInteractionPage({
      layout: THREE_UNPLACED,
      bedId: GARDEN_IDS.ground
    });
    await chooseBrush(page.user);
    await page.user.click(namedButton(PATTERN_NAMES.individual));
    await markUnplaced(page, BED_NAMES.ground, 2);

    tapAt({ x: 250, y: 50 });

    expect(unplacedCount()).toBe(2);
    expect(markedCount()).toBe(1);
    expect(unplacedTab(2)).toHaveAttribute(SELECTED, 'true');
  });
});
