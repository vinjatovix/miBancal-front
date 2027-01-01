import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import {
  getAllSeedLotsByPlant,
  getSeedLot
} from '../../../../src/services/seedLots.service';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  applyDetails,
  openGardenWithCrops,
  saveChanges,
  selectCrops,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import { markBox, markPlantedOn } from '../../../test-utils/cropSeedlingPage';
import {
  changeCardField,
  FIELD_LABELS,
  loadedCardField,
  TOMATO_WITH_TEXTS
} from '../../../test-utils/cropTextsPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage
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

vi.mock('../../../../src/services/cultivationLog.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildCultivationLogServiceMock();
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

const LOT = buildSeedLot({ id: seedLotId(1) });
const TOMATO = { ...TOMATO_WITH_TEXTS, seedLotId: LOT.id };
const DUPLICATE = /^Duplicar/;

async function duplicate({ user }: GardenPage, changes = 1): Promise<void> {
  await user.click(namedButton(DUPLICATE));
  await waitFor(() =>
    expect(savePlantingButton()).toHaveTextContent(`(${changes})`)
  );
}

async function savedCopies(page: GardenPage) {
  await saveChanges(page);
  await waitFor(() => expect(batchPlacePlantInstances).toHaveBeenCalled());
  return vi
    .mocked(batchPlacePlantInstances)
    .mock.calls.flatMap(([{ items }]) => items);
}

describe('LocationLayoutPage - duplicated seedlings', () => {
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

  it('does not copy the mark nor the nursery of a bought seedling', async () => {
    const page = await openGardenWithCrops([
      {
        ...TOMATO_WITH_TEXTS,
        boughtSeedling: {
          plantedAt: SOWING_DAYS.today,
          sownAtEstimated: true,
          nursery: 'Vivero Sol'
        }
      }
    ]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.variety, 'Rosa');
    await applyDetails(page);

    await duplicate(page, 2);

    expect(markBox()).not.toBeChecked();
    const copies = await savedCopies(page);
    expect(copies).toEqual([
      expect.objectContaining({ variety: 'Rosa', sownAt: SOWING_DAYS.today })
    ]);
    expect(copies[0]).not.toHaveProperty('boughtSeedling');
  });

  it('copies a crop marked in the draft as sown today and without its lot', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await markPlantedOn(page, SOWING_DAYS.today);
    await applyDetails(page);

    await duplicate(page, 2);

    expect(markBox()).not.toBeChecked();
    const copies = await savedCopies(page);
    expect(copies).toEqual([
      expect.objectContaining({ variety: 'Raf', sownAt: SOWING_DAYS.today })
    ]);
    expect(copies[0]).not.toHaveProperty('boughtSeedling');
    expect(copies[0]).not.toHaveProperty('seedLotId');
  });

  it('copies a new seedling as a sown crop', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await loadedCardField(FIELD_LABELS.variety);
    await duplicate(page);
    await markPlantedOn(page, SOWING_DAYS.today);
    await applyDetails(page);

    await duplicate(page, 2);

    const [seedling, copy] = await savedCopies(page);
    expect(seedling).toMatchObject({
      boughtSeedling: { plantedAt: SOWING_DAYS.today }
    });
    expect(seedling).not.toHaveProperty('seedLotId');
    expect(copy).toMatchObject({ sownAt: SOWING_DAYS.today });
    expect(copy).not.toHaveProperty('boughtSeedling');
    expect(copy).not.toHaveProperty('seedLotId');
  });
});
