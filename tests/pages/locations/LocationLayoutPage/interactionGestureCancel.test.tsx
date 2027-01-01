import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import { planMarkup } from '../../../test-utils/layoutOutcome';
import {
  dragPlantOver,
  endCatalogDrag,
  goToMode,
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';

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

const PRESSED = 'aria-pressed';
const BED_MENU = 'Acciones del bancal Suelo';
const GREENHOUSE = buildGreenhouseSummary({ position: { x: 500, y: 0 } });

function greenhouseWall(): HTMLElement {
  const wall = layoutCanvas().querySelector<HTMLElement>(
    '.layout-greenhouse__wall-hit'
  );
  if (!wall) throw new Error('The greenhouse wall is not drawn');
  return wall;
}

function tomatoCrop(): HTMLElement {
  return namedButton(/^Tomate/);
}

function seedHole(): HTMLElement {
  return namedButton('Golpe de 2 semillas');
}

describe('LocationLayoutPage - gestures interrupted by another action', () => {
  it('ends a stroke without sowing when V is pressed', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    await user.click(namedButton('Hilera simple'));
    press({ x: 90, y: 100 });
    moveTo({ x: 90, y: 200 });

    await user.keyboard('v');
    release({ x: 90, y: 200 });

    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(savePlantingButton()).toBeDisabled();
  });

  it('ends a marquee when B is pressed and selects nothing on release', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    press({ x: 10, y: 10 });
    moveTo({ x: 90, y: 90 });
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    await user.keyboard('b');
    moveTo({ x: 100, y: 100 });
    release({ x: 100, y: 100 });

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(
      layoutCanvas().querySelector('.location-placement-layer__marquee')
    ).toBeNull();
  });

  it('restores the selection when B interrupts a marquee', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(tomatoCrop());
    press({ x: 5, y: 5 });
    moveTo({ x: 65, y: 65 });
    expect(tomatoCrop()).toHaveAttribute(PRESSED, 'false');

    await user.keyboard('b');

    expect(tomatoCrop()).toHaveAttribute(PRESSED, 'true');
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
  });

  it('restores the selection when B interrupts the drag of a hole', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    tapAt({ x: 280, y: 90 });
    press({ x: 250, y: 50 }, seedHole());
    moveTo({ x: 270, y: 70 });
    expect(placementPreviews()).toHaveLength(2);

    await user.keyboard('b');

    expect(placementPreviews()).toHaveLength(0);
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
    expect(seedHole()).toHaveAttribute(PRESSED, 'false');
  });

  it('ends a crop drag without moving when 1 is pressed', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    press({ x: 50, y: 50 }, pepperCrop());
    moveTo({ x: 80, y: 50 });
    expect(placementPreviews()).toHaveLength(1);

    await user.keyboard('1');
    release({ x: 80, y: 50 });

    expect(screen.getByRole('radio', { name: MODE_NAMES.read })).toBeChecked();
    await goToMode(user, MODE_NAMES.plants);
    expect(savePlantingButton()).toBeDisabled();
    expect(placementPreviews()).toHaveLength(0);
  });

  it('asks for confirmation when 1 is pressed while dragging a bed', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.position });
    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 400 }, groundBed());

    await user.keyboard('1');

    expect(await screen.findByText('¿Descartar los cambios?')).toBeVisible();
    await user.click(namedButton('Seguir editando'));
    expect(namedButton('Deshacer')).toBeEnabled();
    expect(namedButton(BED_MENU)).toBeInTheDocument();
    const dropped = groundBed().innerHTML;
    moveTo({ x: 60, y: 700 }, groundBed());
    expect(groundBed().innerHTML).toBe(dropped);
  });

  it('ends a stroke started on a crop without selecting it when V is pressed', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    await user.click(namedButton('Hilera simple'));
    press({ x: 50, y: 50 }, pepperCrop());
    moveTo({ x: 90, y: 200 }, pepperCrop());

    await user.keyboard('v');
    release({ x: 90, y: 200 }, pepperCrop());

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(savePlantingButton()).toBeDisabled();
  });

  it.each([
    ['bed', groundBed],
    ['greenhouse', greenhouseWall]
  ])(
    'returns a dragged %s to its place on Escape',
    async (_item, draggedElement) => {
      const { user } = await openInteractionPage({
        mode: MODE_NAMES.position,
        layout: buildInteractionGarden({ greenhouses: [GREENHOUSE] })
      });
      tapAt({ x: 60, y: 60 }, draggedElement());
      const before = planMarkup();
      press({ x: 60, y: 60 }, draggedElement());
      moveTo({ x: 60, y: 400 }, draggedElement());
      expect(planMarkup()).not.toBe(before);

      await user.keyboard('{Escape}');
      release({ x: 60, y: 400 }, draggedElement());

      expect(planMarkup()).toBe(before);
      expect(namedButton('Deshacer')).toBeDisabled();
    }
  );

  it('removes the preview of a plant dropped outside the plan', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    startCatalogDrag('Albahaca', 'plant-2');
    dragPlantOver({ x: 90, y: 220 }, 'plant-2');
    expect(placementPreviews()).toHaveLength(1);

    endCatalogDrag('Albahaca');

    expect(placementPreviews()).toHaveLength(0);
    dragPlantOver({ x: 90, y: 220 }, 'plant-2');
    expect(placementPreviews()).toHaveLength(0);
  });

  it('hides the bed menu while the bed is dragged', async () => {
    await openInteractionPage({ mode: MODE_NAMES.position });
    expect(namedButton(BED_MENU)).toBeInTheDocument();

    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 200 }, groundBed());
    expect(screen.queryByRole('button', { name: BED_MENU })).toBeNull();

    release({ x: 60, y: 200 }, groundBed());
    expect(namedButton(BED_MENU)).toBeInTheDocument();
  });
});
