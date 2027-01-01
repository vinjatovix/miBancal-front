import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { getPlantById } from '../../../../src/services/plants.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import type { Plant } from '../../../../src/types/Plants/Plant';
import {
  buildInteractionGarden,
  buildSeedbed,
  GARDEN_IDS
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  dropPlantAt,
  endCatalogDrag,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage,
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

const SEEDS_BY_PLANT: Readonly<Record<string, number>> = {
  'plant-1': 4,
  'plant-2': 2,
  'plant-3': 3
};
const PEPPER_LOT = buildSeedLot({ plantId: 'plant-3' });
const HOLE_POINT = { x: 250, y: 50 };

function plantWithSeeds(id: string): Plant {
  const { phenology } = buildPlant();
  if (!phenology?.sowing) throw new Error('The base plant has no sowing data');
  const min = SEEDS_BY_PLANT[id];
  const sowing = { ...phenology.sowing, seedsPerHole: { min, max: min } };
  return buildPlant({ id, phenology: { ...phenology, sowing } });
}

beforeEach(() => {
  vi.mocked(getPlantById).mockImplementation(async (id) => plantWithSeeds(id));
});

async function openSeedbed() {
  const page = await openInteractionPage({
    layout: buildInteractionGarden({ placedBeds: [buildSeedbed([])] }),
    bedId: GARDEN_IDS.seedbed
  });
  await showCatalog(page.user);
  const loadPlants = () =>
    waitFor(() => expect(page.queryClient.isFetching()).toBe(0));
  const dragToSeedbed = async (name: string, plantId: string) => {
    startCatalogDrag(name, plantId);
    await loadPlants();
    dropPlantAt(HOLE_POINT, plantId);
    endCatalogDrag(name);
  };
  return { ...page, loadPlants, dragToSeedbed };
}

type Page = Awaited<ReturnType<typeof openSeedbed>>;

function holeName(): string | null {
  const marks = layoutCanvas().querySelectorAll('.hole-mark-node');
  expect(marks).toHaveLength(1);
  return marks[0].getAttribute('aria-label');
}

describe('LocationLayoutPage - seeds of a plant dragged to a seedbed', () => {
  it('uses the amount of the dragged plant after releasing another', async () => {
    const { user, dragToSeedbed } = await openSeedbed();
    await user.click(namedButton('Sembrar Pimiento'));
    await user.click(namedButton('Cambiar planta'));

    await dragToSeedbed('Albahaca', 'plant-2');

    expect(holeName()).toBe('Golpe de 2 semillas');
  });

  it('uses the amount of a plant chosen, released and dragged', async () => {
    const { user, dragToSeedbed } = await openSeedbed();
    await user.click(namedButton('Sembrar Pimiento'));
    await user.click(namedButton('Cambiar planta'));

    await dragToSeedbed('Pimiento', 'plant-3');

    expect(holeName()).toBe('Golpe de 3 semillas');
  });

  it.each<[string, (page: Page) => Promise<void>]>([
    [
      'the button to change it',
      ({ user }) => user.click(namedButton('Cambiar planta'))
    ],
    [
      'the select tool',
      ({ user }) => user.click(namedButton(TOOL_NAMES.select))
    ],
    [
      'Escape',
      ({ user }) => {
        namedButton('Cambiar planta').focus();
        return user.keyboard('{Escape}');
      }
    ]
  ])(
    'forgets the number typed for a plant released with %s',
    async (_way, releasePlant) => {
      const page = await openSeedbed();
      await page.user.click(namedButton('Sembrar Pimiento'));
      fireEvent.change(await screen.findByLabelText('Semillas por golpe'), {
        target: { value: '7' }
      });
      await releasePlant(page);

      await page.dragToSeedbed('Albahaca', 'plant-2');

      expect(holeName()).toBe('Golpe de 2 semillas');
    }
  );

  it('warns and sows nothing while the plant is loading', async () => {
    await openSeedbed();
    vi.mocked(getPlantById).mockReturnValue(new Promise(() => undefined));

    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt(HOLE_POINT, 'plant-2');

    expect(
      await screen.findByText(/^La cantidad de semillas de esta planta/)
    ).toBeInTheDocument();
    expect(layoutCanvas().querySelector('.hole-mark-node')).toBeNull();
    expect(savePlantingButton()).toBeDisabled();
  });
});

describe('LocationLayoutPage - seed lot of a plant dragged to a seedbed', () => {
  async function choosePepperLot() {
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([PEPPER_LOT]);
    const page = await openSeedbed();
    await page.user.click(namedButton('Sembrar Pimiento'));
    await page.loadPlants();
    await page.user.selectOptions(
      screen.getByLabelText('Lote de semilla'),
      PEPPER_LOT.id
    );
    return page;
  }

  async function savedSeedLots(user: Page['user']) {
    await user.click(savePlantingButton());
    await waitFor(() => expect(batchPlacePlantInstances).toHaveBeenCalled());
    const [request] = vi.mocked(batchPlacePlantInstances).mock.calls[0];
    return request.items.map((item) => item.seedLotId);
  }

  it('saves another dragged plant without the lot chosen before', async () => {
    const { user, dragToSeedbed } = await choosePepperLot();
    await user.click(namedButton('Cambiar planta'));

    await dragToSeedbed('Albahaca', 'plant-2');

    expect(await savedSeedLots(user)).toEqual([undefined, undefined]);
  });

  it('saves a released plant without its lot when it is dragged', async () => {
    const { user, dragToSeedbed } = await choosePepperLot();
    await user.click(namedButton('Cambiar planta'));

    await dragToSeedbed('Pimiento', 'plant-3');

    expect(await savedSeedLots(user)).toEqual(Array(3).fill(undefined));
  });

  it('saves the chosen plant with its lot when it is sown by tapping', async () => {
    const { user } = await choosePepperLot();

    press(HOLE_POINT);
    release(HOLE_POINT);

    expect(await savedSeedLots(user)).toEqual(Array(3).fill(PEPPER_LOT.id));
  });
});
