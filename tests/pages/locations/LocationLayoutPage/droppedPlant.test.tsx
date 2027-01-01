import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPlantById } from '../../../../src/services/plants.service';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import {
  cropNode,
  detailsCard,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_CROPS,
  SAVED_PEPPER,
  SAVED_SEEDS,
  SAVED_TOMATO,
  stubTouchScreen,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../test-utils/cropOriginField';
import {
  chooseBrush,
  dragPlantOver,
  dropPlantAt,
  endCatalogDrag,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';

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

const { today } = SOWING_DAYS;
const FREE_POINT = { x: 20, y: 220 };
const TAKEN_POINT = SAVED_TOMATO.position ?? FREE_POINT;
const SEEDBED_POINT = { x: 250, y: 80 };
const UNDO = /^Deshacer/;
const PRESSED = 'aria-pressed';
const CROPS_AND_SEEDS = [...SAVED_CROPS, ...SAVED_SEEDS];
const PLACED_CROPS = [SAVED_TOMATO, SAVED_PEPPER];

function dropBasil(point = FREE_POINT): void {
  startCatalogDrag('Albahaca', 'plant-2');
  dropPlantAt(point, 'plant-2');
  endCatalogDrag('Albahaca');
}

function servePlantsWithThreeSeeds(): void {
  const { phenology } = buildPlant();
  if (!phenology?.sowing) throw new Error('The base plant has no sowing');
  const sowing = { ...phenology.sowing, seedsPerHole: { min: 3, max: 3 } };
  vi.mocked(getPlantById).mockImplementation(async (id) =>
    buildPlant({ id, phenology: { ...phenology, sowing } })
  );
}

async function dropBasilOnSeedbed({ queryClient }: GardenPage): Promise<void> {
  startCatalogDrag('Albahaca', 'plant-2');
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  act(() => {
    dropPlantAt(SEEDBED_POINT, 'plant-2');
    endCatalogDrag('Albahaca');
  });
}

async function openWithCatalog(crops = PLACED_CROPS) {
  const page = await openGardenWithCrops(crops);
  await showCatalog(page.user);
  return page;
}

function selectionBar(): HTMLElement {
  return screen.getByRole('toolbar', { name: 'Acciones de selección' });
}

function expectActiveTool(name: string | RegExp): void {
  expect(namedButton(name)).toHaveAttribute(PRESSED, 'true');
}

describe('LocationLayoutPage - plant dropped from the catalogue', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    servePlantsWithThreeSeeds();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('selects the plant and shows its card with another origin', async () => {
    const { user } = await openWithCatalog();
    await chooseBrush(user);

    dropBasil();

    expect(await loadedCardDay()).toHaveValue(today);
    expect(detailsCard()).toHaveTextContent('1 cultivo');
    expect(cropNode('Albahaca')).toHaveAttribute(PRESSED, 'true');
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    expectActiveTool(TOOL_NAMES.select);
  });

  it('takes the plant and its selection away in one step', async () => {
    const page = await openWithCatalog();
    dropBasil();
    await loadedCardDay();

    expect(selectionBar()).toHaveTextContent('1 planta seleccionada');

    await page.user.click(namedButton(UNDO));

    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(selectionBar()).not.toHaveTextContent('1 planta seleccionada');
    expect(
      screen.queryByRole('button', { name: /^Albahaca en/ })
    ).not.toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
    expect(namedButton(UNDO)).toBeDisabled();
  });

  it('keeps the catalog and the tool when the place is taken', async () => {
    await openWithCatalog();

    dropBasil(TAKEN_POINT);

    expectActiveTool(TOOL_NAMES.select);
    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(namedButton('Sembrar Albahaca')).toBeVisible();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('keeps the card of the plant on the page during the drag', async () => {
    await openWithCatalog();
    const card = namedButton('Sembrar Albahaca');

    startCatalogDrag('Albahaca', 'plant-2');
    dragPlantOver(FREE_POINT, 'plant-2');

    expect(card).toBeVisible();
  });

  it('keeps the search when the plant is released outside the plan', async () => {
    const { user } = await openGardenWithCrops(PLACED_CROPS);
    await user.type(screen.getByRole('searchbox'), 'Albahaca');
    await screen.findByRole('button', { name: 'Sembrar Albahaca' });

    startCatalogDrag('Albahaca', 'plant-2');
    endCatalogDrag('Albahaca');

    expect(screen.getByRole('searchbox')).toHaveValue('Albahaca');
    expect(namedButton('Sembrar Albahaca')).toBeVisible();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('selects every seed of the hole dropped on a seedbed', async () => {
    const page = await openWithCatalog(CROPS_AND_SEEDS);

    await dropBasilOnSeedbed(page);

    expect(await loadedCardDay()).toBeVisible();
    expect(detailsCard()).toHaveTextContent('3 cultivos');
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
  });

  it('changes neither the selection nor the tool on a touch screen', async () => {
    stubTouchScreen();
    const page = await openGardenWithCrops(PLACED_CROPS);
    await showCatalog(page.user);
    await chooseBrush(page.user);

    dropBasil();

    expect(savePlantingButton()).toHaveTextContent('Guardar 1');
    expectActiveTool(TOOL_NAMES.brush);
    expect(cropNode('Albahaca')).toHaveAttribute(PRESSED, 'false');
    expect(queryDetailsCard()).not.toBeInTheDocument();
  });
});
