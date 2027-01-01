import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden,
  GARDEN_IDS,
  PEPPER,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { stubTouchScreen } from '../../../test-utils/cropDetailsPage';
import {
  chooseBrush,
  endCatalogDrag,
  goToMode,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  showUnplacedCrops,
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

function markButton(): HTMLElement {
  return namedButton('Seleccionar Albahaca');
}

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

async function markBasil(user: User): Promise<void> {
  await showUnplacedCrops(user);
  await user.click(markButton());
}

async function openMarked() {
  const page = await openInteractionPage();
  await markBasil(page.user);
  return page;
}

function placingPepper(): HTMLElement | null {
  return screen.queryByRole('group', { name: 'Colocar Pimiento' });
}

async function openMarkedWithPepper() {
  const page = await openMarked();
  tapAt({ x: 50, y: 50 }, namedButton(/^Pimiento/));
  return page;
}

describe('LocationLayoutPage - marking an unplaced crop', () => {
  it('leaves no pressed button after visiting read mode', async () => {
    const { user } = await openMarked();
    expect(markButton()).toHaveAttribute(PRESSED, 'true');

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);
    await showUnplacedCrops(user);

    expect(markButton()).toHaveAttribute(PRESSED, 'false');
  });

  it('releases the catalog plant on a touch screen', async () => {
    stubTouchScreen();
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Pimiento'));
    expect(screen.getByText('Colocar Pimiento')).toBeVisible();

    await showUnplacedCrops(user);
    await user.click(markButton());

    expect(screen.queryByText('Colocar Pimiento')).not.toBeInTheDocument();
    expect(markButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('is undone when a catalog plant is chosen', async () => {
    const { user } = await openMarked();
    await showCatalog(user);

    await user.click(namedButton('Sembrar Pimiento'));

    expect(placingPepper()).toBeInTheDocument();
    await user.click(namedButton('Cambiar planta'));
    await showUnplacedCrops(user);
    expect(markButton()).toHaveAttribute(PRESSED, 'false');
  });

  it('survives the drag of a catalog plant', async () => {
    const { user } = await openMarked();
    await showCatalog(user);

    startCatalogDrag('Pimiento', 'plant-3');
    endCatalogDrag('Pimiento');

    await showUnplacedCrops(user);
    expect(markButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('keeps the crop marked when a placed one is pressed', async () => {
    await openMarkedWithPepper();

    expect(namedButton(/^Pimiento/)).toHaveAttribute(PRESSED, 'false');
    expect(markButton()).toHaveAttribute(PRESSED, 'true');
    expect(savePlantingButton()).toBeDisabled();
  });

  it('deletes nothing after pressing a placed one', async () => {
    const { user } = await openMarkedWithPepper();

    await user.keyboard('{Delete}');

    expect(namedButton(/^Pimiento/)).toBeInTheDocument();
    expect(markButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('blocks neither the tools nor the patterns', async () => {
    await openMarked();

    expect(namedButton(TOOL_NAMES.select)).toBeEnabled();
    expect(namedButton(TOOL_NAMES.brush)).toBeEnabled();
    expect(namedButton('Doble hilera')).toBeEnabled();
  });

  it('keeps saving, undoing and redoing available', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt(FREE_POINT);
    tapAt({ x: 90, y: 100 });
    await user.click(namedButton('Deshacer'));
    await user.click(namedButton('Cambiar planta'));

    await markBasil(user);

    expect(savePlantingButton()).toBeEnabled();
    expect(namedButton('Deshacer')).toBeEnabled();
    expect(namedButton('Rehacer')).toBeEnabled();
  });

  it('continues when leaving with pending changes is cancelled', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt(FREE_POINT);
    await user.click(namedButton('Cambiar planta'));
    await markBasil(user);

    await goToMode(user, MODE_NAMES.read);
    await user.click(
      await screen.findByRole('button', { name: 'Seguir editando' })
    );

    expect(markButton()).toHaveAttribute(PRESSED, 'true');
  });

  it('hides the card of the selected hole', async () => {
    const { user } = await openInteractionPage({
      bedId: GARDEN_IDS.seedbed
    });
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(namedButton('Golpe de 2 semillas'));
    const card = () =>
      screen.queryByRole('region', { name: 'Golpe de semillas' });
    expect(card()).toBeInTheDocument();

    await chooseBrush(user);
    await markBasil(user);

    expect(card()).not.toBeInTheDocument();
  });

  it('places the crop on its bed', async () => {
    const { user } = await openInteractionPage({
      layout: buildInteractionGarden({
        placedBeds: [buildGroundBed([PEPPER, UNPLACED_BASIL])]
      })
    });
    await markBasil(user);

    tapAt(FREE_POINT);

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
    expect(namedButton(/^Albahaca en 90, 220/)).toHaveAttribute(
      PRESSED,
      'true'
    );
  });
});
