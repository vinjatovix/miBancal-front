import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  associationLine,
  chooseBrush,
  groundBed,
  isTransparent,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  serveAssociation,
  showCatalog,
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

beforeEach(serveAssociation);

const PRESSED = 'aria-pressed';
const FREE_POINT = { x: 90, y: 220 };

function drawn(selector: string): Element | null {
  return layoutCanvas().querySelector(selector);
}

function tomatoCrop(): HTMLElement {
  return namedButton(/^Tomate/);
}

async function openSelecting(bedId: string | null = null) {
  const page = await openInteractionPage({ bedId });
  await page.user.click(namedButton(TOOL_NAMES.select));
  return page;
}

async function openWithPlant(pattern = 'Individual') {
  const page = await openInteractionPage();
  await showCatalog(page.user);
  await page.user.click(namedButton('Sembrar Albahaca'));
  await page.user.click(namedButton(pattern));
  return page;
}

describe('LocationLayoutPage - pointer response while selecting', () => {
  it('selects a crop at rest and keeps the lines inspectable', async () => {
    const { user } = await openSelecting();
    expect(isTransparent(associationLine())).toBe(false);

    await user.click(pepperCrop());

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
  });

  it('moves the selected crops and offers their actions', async () => {
    const { user } = await openSelecting(GARDEN_IDS.ground);
    await user.click(pepperCrop());
    expect(namedButton('Trasplantar')).toBeEnabled();

    press({ x: 50, y: 50 });
    moveTo({ x: 60, y: 60 });
    release({ x: 60, y: 60 });

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });

  it('only draws the marquee while it is held', async () => {
    await openSelecting(GARDEN_IDS.ground);

    press({ x: 5, y: 5 });
    moveTo({ x: 100, y: 100 });

    expect(drawn('.location-placement-layer__marquee')).not.toBeNull();
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
    expect(tomatoCrop()).toHaveAttribute(PRESSED, 'false');
    release({ x: 100, y: 100 });
    expect(drawn('.location-placement-layer__marquee')).toBeNull();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('only drags the pressed hole', async () => {
    await openSelecting(GARDEN_IDS.seedbed);

    press({ x: 250, y: 50 }, namedButton('Golpe de 2 semillas'));
    moveTo({ x: 270, y: 70 });

    expect(placementPreviews()).toHaveLength(2);
    expect(drawn('.location-placement-layer__marquee')).toBeNull();
    release({ x: 270, y: 70 });
    expect(placementPreviews()).toHaveLength(0);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (2)');
  });

  it('only drags the selected group', async () => {
    await openSelecting(GARDEN_IDS.ground);
    press({ x: 5, y: 5 });
    moveTo({ x: 110, y: 200 });
    release({ x: 110, y: 200 });

    press({ x: 50, y: 50 });
    moveTo({ x: 60, y: 60 });

    expect(placementPreviews()).toHaveLength(2);
    release({ x: 60, y: 60 });
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (2)');
  });
});

describe('LocationLayoutPage - pointer response with the brush', () => {
  it('activates beds and leaves the crops alone without a plant', async () => {
    const { user } = await openInteractionPage({ bedId: null });
    await chooseBrush(user);
    expect(isTransparent(associationLine())).toBe(false);

    tapAt({ x: 100, y: 230 }, groundBed());
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(savePlantingButton()).toBeDisabled();

    tapAt({ x: 50, y: 50 }, pepperCrop());
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
  });

  it('sows on the bed and lets the pointer through the lines with a plant', async () => {
    await openWithPlant();
    expect(isTransparent(associationLine())).toBe(true);

    tapAt(FREE_POINT);

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });

  it('only draws the stroke while it is held', async () => {
    await openWithPlant('Hilera simple');

    press({ x: 95, y: 90 });
    moveTo({ x: 95, y: 200 });

    expect(drawn('.bed-brush-preview-layer__directrix')).not.toBeNull();
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(savePlantingButton()).toBeDisabled();
    release({ x: 95, y: 200 });
    expect(drawn('.bed-brush-preview-layer__directrix')).toBeNull();
    expect(savePlantingButton()).toBeEnabled();
  });

  it('deselects the crop and sows when a plant is chosen', async () => {
    const { user } = await openSelecting(GARDEN_IDS.ground);
    await user.click(pepperCrop());
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    await chooseBrush(user);
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(isTransparent(associationLine())).toBe(true);
    tapAt(FREE_POINT);

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });

  it('neither moves nor selects the pressed crop with the brush', async () => {
    await openWithPlant();

    press({ x: 50, y: 50 }, pepperCrop());
    moveTo({ x: 60, y: 60 }, pepperCrop());

    expect(placementPreviews()).toHaveLength(0);
    release({ x: 60, y: 60 }, pepperCrop());
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(savePlantingButton()).toBeDisabled();
    expect(screen.queryAllByRole('button', { name: /^Albahaca/ })).toHaveLength(
      0
    );
  });
});
