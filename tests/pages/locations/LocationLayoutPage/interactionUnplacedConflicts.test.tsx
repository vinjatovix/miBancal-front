import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden,
  GARDEN_IDS,
  PEPPER,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import {
  goToMode,
  MODE_NAMES,
  namedButton,
  openInteractionPage,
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

const FREE_POINT = { x: 90, y: 220 };
const PRESSED = 'aria-pressed';

function placeButton(): HTMLElement {
  return namedButton('Colocar Albahaca');
}

function selectionBar() {
  return within(screen.getByRole('toolbar', { name: 'Acciones de selección' }));
}

async function openPlacing() {
  const page = await openInteractionPage();
  await page.user.click(placeButton());
  return page;
}

async function openPlacingWithSelection() {
  const page = await openInteractionPage();
  await page.user.click(namedButton(TOOL_NAMES.select));
  await page.user.click(namedButton(/^Pimiento/));
  await page.user.click(placeButton());
  return page;
}

describe('LocationLayoutPage - placing an unplaced crop', () => {
  it('leaves no pressed button after visiting read mode', async () => {
    const { user } = await openPlacing();
    expect(placeButton()).toHaveAttribute(PRESSED, 'true');

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);

    expect(placeButton()).toHaveAttribute(PRESSED, 'false');
  });

  it('releases the catalog plant when the placement starts', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Pimiento'));
    expect(namedButton('Sembrar Pimiento')).toHaveAttribute(PRESSED, 'true');

    await user.click(placeButton());

    expect(namedButton('Sembrar Pimiento')).toHaveAttribute(PRESSED, 'false');
    expect(placeButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('ends when a catalog plant is chosen', async () => {
    const { user } = await openPlacing();
    await showCatalog(user);

    await user.click(namedButton('Sembrar Pimiento'));

    expect(placeButton()).toHaveAttribute(PRESSED, 'false');
    expect(namedButton('Sembrar Pimiento')).toHaveAttribute(PRESSED, 'true');
  });

  it('ends when a catalog plant is dragged', async () => {
    const { user } = await openPlacing();
    await showCatalog(user);

    startCatalogDrag('Pimiento', 'plant-3');

    expect(placeButton()).toHaveAttribute(PRESSED, 'false');
  });

  it('ignores the tool, delete and duplicate keys', async () => {
    const { user } = await openPlacingWithSelection();

    await user.keyboard('bpv{Delete}{Control>}d{/Control}{Meta>}d{/Meta}');

    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton(/^Pimiento/)).toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
    expect(placeButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('blocks the tools, the selection bar and selecting other crops', async () => {
    await openPlacingWithSelection();

    expect(namedButton(TOOL_NAMES.select)).toBeDisabled();
    expect(namedButton(TOOL_NAMES.brush)).toBeDisabled();
    expect(namedButton('Seleccionar Albahaca')).toBeDisabled();
    expect(selectionBar().getAllByRole('button').length).toBeGreaterThan(0);
    selectionBar()
      .getAllByRole('button')
      .forEach((button) => expect(button).toBeDisabled());
    expect(namedButton('Trasplantar')).toBeDisabled();
  });

  it('blocks the pattern bar', async () => {
    await openPlacing();

    expect(namedButton('Doble hilera')).toBeDisabled();
  });

  it('keeps the selection when it ends', async () => {
    const { user } = await openPlacingWithSelection();

    await user.keyboard('{Escape}');

    expect(placeButton()).toHaveAttribute(PRESSED, 'false');
    expect(namedButton(/^Pimiento/)).toHaveAttribute(PRESSED, 'true');
  });

  it('keeps saving, undoing and redoing available', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt(FREE_POINT);
    tapAt({ x: 90, y: 100 });
    await user.click(namedButton('Deshacer'));

    await user.click(placeButton());

    expect(savePlantingButton()).toBeEnabled();
    expect(namedButton('Deshacer')).toBeEnabled();
    expect(namedButton('Rehacer')).toBeEnabled();
  });

  it('continues when leaving with pending changes is cancelled', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt(FREE_POINT);
    await user.click(placeButton());

    await goToMode(user, MODE_NAMES.read);
    await user.click(
      await screen.findByRole('button', { name: 'Seguir editando' })
    );

    expect(placeButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('keeps the hole card visible with its buttons blocked', async () => {
    const { user } = await openInteractionPage({
      bedId: GARDEN_IDS.seedbed
    });
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(namedButton('Golpe de 2 semillas'));

    await user.click(placeButton());

    const card = screen.getByRole('region', { name: 'Golpe de semillas' });
    expect(within(card).getAllByRole('button')).toHaveLength(4);
    within(card)
      .getAllByRole('button')
      .forEach((button) => expect(button).toBeDisabled());
  });

  it('places the crop on its bed and frees the tools', async () => {
    const { user } = await openInteractionPage({
      layout: buildInteractionGarden({
        placedBeds: [buildGroundBed([PEPPER, UNPLACED_BASIL])]
      })
    });
    await user.click(placeButton());

    tapAt(FREE_POINT);

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
    expect(namedButton(TOOL_NAMES.brush)).toBeEnabled();
  });
});
