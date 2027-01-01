import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { seedLotOptions } from '../../../../src/shared/utils/seedLot/seedLotPresentation';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  applyDetails,
  cardDay,
  chooseSelectTool,
  detailsCard,
  openGardenWithCrops,
  SAVED_PEPPER,
  SAVED_TOMATO,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  expectSeveralOrigins,
  ORIGIN_TEXTS
} from '../../../test-utils/cropOriginField';
import {
  changePlantedDay,
  clearMark,
  clickMark,
  estimatedBox,
  markBox,
  markPlantedOn,
  plantedField,
  queryPlantedField
} from '../../../test-utils/cropSeedlingPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS
} from '../../../test-utils/cropTextsPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  freezeToday,
  setDay,
  SOWING_DAYS
} from '../../../test-utils/sowingDayPage';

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

const { threeWeeksAgo, yesterday, today } = SOWING_DAYS;
const LOT = buildSeedLot({ id: seedLotId(1) });
const LOT_BLOCK = 'Un plantón de vivero no lleva lote de semillas';
const TOMATO_WITH_LOT = { ...SAVED_TOMATO, seedLotId: LOT.id };
const SEEDLING = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday, sownAtEstimated: true }
} as const;
const FROM_SOL = {
  ...SEEDLING,
  boughtSeedling: { plantedAt: yesterday, nursery: 'Vivero Sol' }
} as const;

async function correctNursery(page: GardenPage): Promise<void> {
  await selectCrops(page, TOMATO_NAME);
  await changeCardField(FIELD_LABELS.nursery, 'Vivero Luna');
  await applyDetails(page);
}

describe('LocationLayoutPage - bought seedlings', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([LOT]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('marks a saved crop, removes its lot and keeps the data after reloading', async () => {
    const page = await openGardenWithCrops([TOMATO_WITH_LOT]);
    await selectCrops(page, TOMATO_NAME);
    await clickMark(page);
    expect(plantedField()).toHaveValue('');
    expect(detailsCard()).toHaveTextContent(ORIGIN_TEXTS.removesLot);
    expect(cardField(FIELD_LABELS.lot)).toBeDisabled();
    expect(cardField(FIELD_LABELS.lot)).toHaveAccessibleDescription(LOT_BLOCK);
    await waitFor(() =>
      expect(cardField(FIELD_LABELS.lot)).toHaveDisplayValue(
        seedLotOptions([LOT], today)[0].label
      )
    );
    changePlantedDay(today);
    await page.user.click(estimatedBox());
    await applyDetails(page);
    expect(savePlantingButton()).toHaveTextContent('(1)');

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: 1,
        seedLotId: null,
        boughtSeedling: { plantedAt: today, sownAtEstimated: true }
      }
    ]);
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(markBox()).toBeChecked();
    expect(plantedField()).toHaveValue(today);
    expect(estimatedBox()).toBeChecked();
    expect(cardDay()).toHaveValue(yesterday);
    expect(cardField(FIELD_LABELS.lot)).toHaveAccessibleDescription(LOT_BLOCK);
  });

  it('asks for the day and changes nothing without it', async () => {
    const page = await openGardenWithCrops([SAVED_TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await clickMark(page);

    await applyDetails(page);

    expect(within(detailsCard()).getByRole('alert')).toHaveTextContent(
      'Elige el día en que se plantó'
    );
    expect(plantedField()).toHaveFocus();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
  });

  it('gives the lot and the mark back in one undo', async () => {
    const page = await openGardenWithCrops([TOMATO_WITH_LOT]);
    await selectCrops(page, TOMATO_NAME);
    await markPlantedOn(page, today);
    await applyDetails(page);

    await page.user.click(namedButton(/^Deshacer/));

    expect(markBox()).not.toBeChecked();
    expect(savePlantingButton()).toBeDisabled();
    await waitFor(() =>
      expect(cardField(FIELD_LABELS.lot)).toHaveValue(LOT.id)
    );
    await page.user.click(namedButton(/^Rehacer/));
    expect(plantedField()).toHaveValue(today);
    expect(savePlantingButton()).toHaveTextContent('(1)');
  });

  it('removes the mark without changing the sowing day', async () => {
    const page = await openGardenWithCrops([SEEDLING]);
    await selectCrops(page, TOMATO_NAME);
    await clearMark(page);
    expect(queryPlantedField()).not.toBeInTheDocument();
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, boughtSeedling: null }
    ]);
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(markBox()).not.toBeChecked();
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });

  it('sends that the sowing day is no longer estimated', async () => {
    const page = await openGardenWithCrops([SEEDLING]);
    await selectCrops(page, TOMATO_NAME);
    await waitFor(() => expect(estimatedBox()).toBeEnabled());
    await page.user.click(estimatedBox());
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: 1,
        boughtSeedling: { sownAtEstimated: false }
      }
    ]);
    await waitFor(() => expect(estimatedBox()).toBeEnabled());
    expect(estimatedBox()).not.toBeChecked();
  });

  it('marks a seedling and a sown crop together', async () => {
    const page = await openGardenWithCrops([SEEDLING, SAVED_PEPPER]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await waitFor(() => expect(markBox()).toBeEnabled());
    expectSeveralOrigins();
    expect(queryPlantedField()).not.toBeInTheDocument();
    await clickMark(page);
    expect(plantedField()).toHaveAccessibleDescription('Varios valores');
    changePlantedDay(today);
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(
      Object.fromEntries(
        sentUpdates().map(({ id, boughtSeedling }) => [id, boughtSeedling])
      )
    ).toEqual({
      [GARDEN_IDS.tomato]: { plantedAt: today },
      [GARDEN_IDS.pepper]: { plantedAt: today }
    });
  });

  it('creates three new seedlings in one request without a lot', async () => {
    const page = await openGardenWithCrops([]);
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    setDay(threeWeeksAgo);
    for (const y of [40, 100, 160]) tapAt({ x: 50, y });
    await chooseSelectTool(page);
    const nodes = screen.getAllByRole('button', { name: /^Albahaca(,| en)/ });
    expect(nodes).toHaveLength(3);
    nodes.forEach((node, index) => {
      fireEvent.click(node, { shiftKey: index > 0 });
    });
    expect(detailsCard()).toHaveTextContent('3 cultivos');

    await markPlantedOn(page, yesterday);
    await applyDetails(page);
    await saveSuccessfully(page);

    const { calls } = vi.mocked(batchPlacePlantInstances).mock;
    expect(calls).toHaveLength(1);
    const [[{ items }]] = calls;
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).toMatchObject({
        sownAt: threeWeeksAgo,
        boughtSeedling: { plantedAt: yesterday }
      });
      expect(item).not.toHaveProperty('seedLotId');
      expect(item).not.toHaveProperty('holeId');
    }
    expect(sentUpdates()).toEqual([]);
  });

  it('sends only the corrected nursery', async () => {
    const page = await openGardenWithCrops([FROM_SOL]);
    await correctNursery(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: 1,
        boughtSeedling: { nursery: 'Vivero Luna' }
      }
    ]);
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(cardField(FIELD_LABELS.nursery)).toHaveValue('Vivero Luna');
    expect(plantedField()).toHaveValue(yesterday);
  });

  it('gives the previous nursery back when it is undone', async () => {
    const page = await openGardenWithCrops([FROM_SOL]);
    await correctNursery(page);

    await page.user.click(namedButton(/^Deshacer/));

    expect(cardField(FIELD_LABELS.nursery)).toHaveValue('Vivero Sol');
    expect(savePlantingButton()).toBeDisabled();
  });

  it('keeps the corrected nursery in the draft when the server rejects it', async () => {
    const page = await openGardenWithCrops([FROM_SOL]);
    await correctNursery(page);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new ApiError('Validation failed', 400, {
        'items.0.boughtSeedling.nursery': 'is not valid'
      })
    );

    await saveChanges(page);

    await screen.findByText(
      `El servidor no acepta el vivero de ${TOMATO_NAME}. Corrígelo y vuelve a guardar.`
    );
    expect(savePlantingButton()).toHaveTextContent('(1)');
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(cardField(FIELD_LABELS.nursery)).toHaveValue('Vivero Luna');
  });
});
