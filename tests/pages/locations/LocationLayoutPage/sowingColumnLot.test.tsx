import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAllSeedLotsByPlant,
  getSeedLot
} from '../../../../src/services/seedLots.service';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
import {
  chooseSelectTool,
  detailsCard,
  openGardenWithCrops,
  SAVED_SEEDS,
  SAVED_TOMATO,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday } from '../../../test-utils/sowingDayPage';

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
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

const LOT = buildSeedLot();
const TOMATO = { ...SAVED_TOMATO, seedLotId: LOT.id };
const SEEDS = SAVED_SEEDS.map((seed) => ({ ...seed, seedLotId: LOT.id }));
const LOT_TILE = { name: /Golpe de semillas/ };

describe('LocationLayoutPage - lot tile of the selected crops', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([LOT]);
    vi.mocked(getSeedLot).mockResolvedValue(LOT);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('leaves the lot of a single crop to the details card on desktop', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);

    expect(detailsCard()).toBeVisible();
    expect(screen.queryByRole('region', LOT_TILE)).not.toBeInTheDocument();
  });

  it('keeps the tile of a hole on desktop', async () => {
    const page = await openGardenWithCrops([TOMATO, ...SEEDS]);
    await chooseSelectTool(page);
    fireEvent.click(namedButton('Golpe de 2 semillas'));

    expect(await screen.findByRole('region', LOT_TILE)).toBeVisible();
  });

  it('keeps the tile of a single crop on a touch screen', async () => {
    stubTouchScreen();
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);

    expect(await screen.findByRole('region', LOT_TILE)).toBeVisible();
  });
});
