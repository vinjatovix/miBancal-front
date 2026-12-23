import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  placementPreviews,
  restoreLayoutPage,
  showCatalog,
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

async function rememberPepper({ user }: Page): Promise<void> {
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

  it('blocks selecting and placing unplaced crops', async () => {
    await placeTransplant();

    expect(namedButton('Seleccionar Albahaca')).toBeDisabled();
    expect(namedButton('Colocar Albahaca')).toBeDisabled();
  });

  it('blocks releasing the plant from the collapsed catalog on mobile', async () => {
    emulateTouchDevice();
    await placeTransplant(rememberPepper);

    expect(namedButton('Cancelar siembra')).toBeDisabled();
  });

  it('keeps the remembered plant when Escape leaves the placement', async () => {
    const { user } = await placeTransplant(rememberPepper);

    await user.keyboard('{Escape}');
    await user.click(namedButton(TOOL_NAMES.brush));

    expect(namedButton('Sembrar Pimiento')).toHaveAttribute(PRESSED, 'true');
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
  });
});
