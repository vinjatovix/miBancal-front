import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createBed } from '../../../../src/services/beds.service';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  PEPPER,
  TOMATO,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildUnplacedBed } from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  chooseTransplant,
  placeTransplant,
  transplantBar
} from '../../../test-utils/interactionTransplantPage';
import {
  isInactive,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  showUnplacedCrops,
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
const FULL_GARDEN = buildInteractionGarden();
const GARDEN_WITHOUT_BASIL = buildInteractionGarden({
  placedBeds: [buildGroundBed([PEPPER, TOMATO]), buildSeedbed()]
});

type Page = Awaited<ReturnType<typeof openInteractionPage>>;

async function selectPepperAndTomato({ user }: Page): Promise<void> {
  await user.click(namedButton(TOOL_NAMES.select));
  await user.click(namedButton(/^Pimiento/));
  await user.keyboard('{Shift>}');
  await user.click(namedButton(/^Tomate/));
  await user.keyboard('{/Shift}');
}

describe('LocationLayoutPage - elements removed by a refresh', () => {
  it('unmarks a removed crop and does not mark it again', async () => {
    const { user, refresh } = await openInteractionPage();
    await showUnplacedCrops(user);
    await user.click(namedButton('Seleccionar Albahaca'));

    await refresh(GARDEN_WITHOUT_BASIL);
    expect(
      screen.queryByRole('button', { name: 'Seleccionar Albahaca' })
    ).toBeNull();

    await refresh(FULL_GARDEN);
    expect(namedButton('Seleccionar Albahaca')).toHaveAttribute(
      PRESSED,
      'false'
    );
  });

  it('keeps the rest of the selection', async () => {
    const page = await openInteractionPage();
    await selectPepperAndTomato(page);
    expect(namedButton(/^Pimiento/)).toHaveAttribute(PRESSED, 'true');

    await page.refresh(
      buildInteractionGarden({
        placedBeds: [buildGroundBed([TOMATO, UNPLACED_BASIL]), buildSeedbed()]
      })
    );
    await page.refresh(FULL_GARDEN);

    expect(namedButton(/^Tomate/)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton(/^Pimiento/)).toHaveAttribute(PRESSED, 'false');
  });

  it('ends a stroke without sowing when its bed is removed', async () => {
    const { user, refresh } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    await user.click(namedButton('Hilera simple'));
    press({ x: 90, y: 100 });
    moveTo({ x: 90, y: 200 });

    await refresh(buildInteractionGarden({ placedBeds: [buildSeedbed()] }));
    await refresh(FULL_GARDEN);
    release({ x: 90, y: 200 });

    expect(savePlantingButton()).toBeDisabled();
  });

  it('keeps a new bed selected after the refresh', async () => {
    const newBed = { id: 'bed-new', name: 'Bancal nuevo' };
    const { user, refresh } = await openInteractionPage({
      mode: MODE_NAMES.position
    });
    vi.mocked(createBed).mockResolvedValue({
      bed: buildBed(newBed),
      etag: '"1"'
    });
    await user.click(namedButton('Añadir'));
    await user.click(
      screen.getByRole('menuitem', { name: 'Maceta o contenedor' })
    );
    await user.type(
      await screen.findByLabelText('Nombre de la maceta o contenedor'),
      newBed.name
    );
    await user.type(screen.getByLabelText('Diámetro (cm)'), '40');
    await user.type(
      screen.getByLabelText('Profundidad de sustrato (cm)'),
      '35'
    );
    await user.click(namedButton('Crear'));
    await waitFor(() => expect(createBed).toHaveBeenCalledOnce());

    await refresh(
      buildInteractionGarden({ unplacedBeds: [buildUnplacedBed(newBed)] })
    );

    expect(
      await screen.findByRole('listitem', { current: true })
    ).toHaveTextContent(newBed.name);
  });

  it('keeps the selection after saving', async () => {
    const page = await openInteractionPage();
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    tapAt({ x: 90, y: 220 });
    await selectPepperAndTomato(page);

    await page.user.click(savePlantingButton());
    await waitFor(() => expect(isInactive(savePlantingButton())).toBe(true));

    expect(namedButton(/^Pimiento/)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton(/^Tomate/)).toHaveAttribute(PRESSED, 'true');
  });

  it('takes a removed destination out of the transplant list', async () => {
    const { dialog, refresh } = await chooseTransplant();
    const seedbed = () =>
      within(dialog).queryByRole('radio', { name: /^Semillero/ });
    expect(seedbed()).toBeChecked();

    await refresh(buildInteractionGarden({ placedBeds: [buildGroundBed()] }));

    expect(dialog).toBeInTheDocument();
    expect(seedbed()).toBeNull();
    expect(
      within(dialog).getByRole('radio', { name: /^Terraza/ })
    ).not.toBeChecked();
  });

  it('returns to the destination list when it is removed while placing', async () => {
    const { refresh } = await placeTransplant();

    await refresh(buildInteractionGarden({ placedBeds: [buildGroundBed()] }));

    expect(transplantBar()).toBeNull();
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).queryByRole('radio', { name: /^Semillero/ })
    ).toBeNull();
  });
});
