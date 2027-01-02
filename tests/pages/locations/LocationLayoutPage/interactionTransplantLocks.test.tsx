import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  detailsCard,
  queryDetailsCard
} from '../../../test-utils/cropDetailsPage';
import {
  placeTransplant,
  HOLE_TO_GROUND,
  submitTransplant,
  transplantBar
} from '../../../test-utils/interactionTransplantPage';
import {
  dropPlantAt,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  restoreLayoutPage,
  showCatalog,
  showUnplacedCrops,
  startCatalogDrag,
  stubLayoutPage,
  TOOL_NAMES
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

type Page = Awaited<ReturnType<typeof openInteractionPage>>;

const PRESSED = 'aria-pressed';
const FREE_POINT = { x: 90, y: 220 };
const desktopMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = desktopMatchMedia;
});

function emulateTouchDevice(): void {
  window.matchMedia = (query) => ({
    ...desktopMatchMedia(query),
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  });
}

async function choosePepper({ user }: Page): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Pimiento'));
}

describe('LocationLayoutPage - locks while transplanting', () => {
  it('blocks the catalog cards and their drag', async () => {
    await placeTransplant(({ user }) => showCatalog(user));

    const card = namedButton('Sembrar Albahaca');
    expect(card).toBeDisabled();
    expect(card).toHaveAttribute('draggable', 'false');
  });

  it('adds no crop when a plant is dropped on the plan', async () => {
    await placeTransplant(({ user }) => showCatalog(user));
    const crops = () =>
      within(layoutCanvas() as HTMLElement).queryAllByRole('button', {
        name: /^Albahaca/
      });

    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt(FREE_POINT, 'plant-2');

    expect(crops()).toHaveLength(0);
    expect(placementPreviews()).toHaveLength(0);
    expect(namedButton('Deshacer')).toBeDisabled();
  });

  it('blocks selecting unplaced crops', async () => {
    const { user } = await placeTransplant();
    await showUnplacedCrops(user);

    expect(namedButton('Seleccionar Albahaca')).toBeDisabled();
  });

  it('leaves only the plan and the transplant tools on mobile', async () => {
    emulateTouchDevice();
    const { user } = await placeTransplant(undefined, HOLE_TO_GROUND);

    expect(
      screen.getByRole('toolbar', { name: 'Colocar el trasplante en Suelo' })
    ).toHaveFocus();
    expect(
      screen.getByRole('toolbar', { name: 'Brochas de siembra' })
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Deshacer' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Catálogo' })).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();

    await user.click(namedButton('Cancelar'));

    expect(
      screen.queryByRole('toolbar', { name: 'Colocar el trasplante en Suelo' })
    ).toBeNull();
    expect(screen.getAllByRole('radio')).not.toHaveLength(0);
  });

  it('offers no patterns on mobile when the destination is a seedbed', async () => {
    emulateTouchDevice();
    await placeTransplant();

    expect(transplantBar()).toBeVisible();
    expect(
      screen.queryByRole('toolbar', { name: 'Brochas de siembra' })
    ).toBeNull();
  });

  it('goes back to the select tool without a plant when Escape leaves the placement', async () => {
    const { user } = await placeTransplant(choosePepper);

    await user.keyboard('{Escape}');

    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(
      screen.queryByRole('group', { name: 'Colocar Pimiento' })
    ).not.toBeInTheDocument();
  });

  it('shows the blocked catalog alone and then the crop again', async () => {
    const { user } = await placeTransplant(({ user }) => showCatalog(user));
    expect(screen.getByRole('searchbox')).toBeVisible();
    expect(queryDetailsCard()).not.toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
    expect(detailsCard()).toBeVisible();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('stays open when Escape is pressed while submitting', async () => {
    const { user } = await submitTransplant();

    await user.keyboard('{Escape}');

    expect(transplantBar()).toBeInTheDocument();
  });

  it('keeps the hole card visible with its buttons blocked', async () => {
    await placeTransplant(undefined, HOLE_TO_GROUND);

    const card = screen.getByRole('region', { name: 'Golpe de semillas' });
    const buttons = within(card).getAllByRole('button');
    expect(buttons).toHaveLength(4);
    buttons.forEach((button) => expect(button).toBeDisabled());
    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('shows the details of the seeds again when the transplant is cancelled', async () => {
    const { user } = await placeTransplant(undefined, HOLE_TO_GROUND);

    await user.keyboard('{Escape}');

    expect(
      screen.getByRole('region', { name: 'Golpe de semillas' })
    ).toBeVisible();
    expect(detailsCard()).toHaveTextContent('2 cultivos');
  });
});
