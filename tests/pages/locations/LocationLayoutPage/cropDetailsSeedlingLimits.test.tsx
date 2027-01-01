import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  applyDetails,
  cardDay,
  changeCardDay,
  chooseSelectTool,
  clickCrops,
  detailsCard,
  openGardenWithCrops,
  SAVED_PEPPER,
  SAVED_SEEDS,
  SAVED_TOMATO,
  saveChanges,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  expectSeveralOrigins,
  ORIGIN_TEXTS,
  queryOriginQuestion
} from '../../../test-utils/cropOriginField';
import {
  changePlantedDay,
  markBox,
  markPlantedOn,
  plantedField
} from '../../../test-utils/cropSeedlingPage';
import {
  changeOnServer,
  reconnect
} from '../../../test-utils/changedElsewherePage';
import { cardField, FIELD_LABELS } from '../../../test-utils/cropTextsPage';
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

const { threeWeeksAgo, yesterday, today, nextYear } = SOWING_DAYS;
const LOT = buildSeedLot({ id: seedLotId(1) });
const SEEDLING = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday, sownAtEstimated: true }
} as const;

describe('LocationLayoutPage - limits of bought seedlings', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([LOT]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('explains the limits of both days', async () => {
    const page = await openGardenWithCrops([
      {
        ...SEEDLING,
        boughtSeedling: { plantedAt: '2026-12-23' },
        transplantedAt: yesterday
      }
    ]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(today);
    await applyDetails(page);
    expect(cardDay()).toHaveAccessibleDescription(
      `${TOMATO_NAME}: la siembra no puede ser posterior al día en que se plantó, el 23 de diciembre`
    );

    await changeCardDay(threeWeeksAgo);
    changePlantedDay(today);
    await applyDetails(page);

    expect(plantedField()).toHaveAccessibleDescription(
      `${TOMATO_NAME}: el día en que se plantó no puede ser posterior al primer trasplante, del 24 de diciembre`
    );
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
  });

  it('announces a planned planting', async () => {
    const page = await openGardenWithCrops([SAVED_TOMATO]);
    await selectCrops(page, TOMATO_NAME);

    await markPlantedOn(page, nextYear);

    expect(plantedField()).toHaveAccessibleDescription(
      'Plantación prevista para el 4 de enero de 2027'
    );
  });

  it('keeps the day and its error in sight when a change elsewhere leaves both kinds of crops', async () => {
    const page = await openGardenWithCrops([
      SEEDLING,
      { ...SAVED_PEPPER, boughtSeedling: { plantedAt: yesterday } }
    ]);
    await selectCrops(page, 'Pimiento', TOMATO_NAME);
    await waitFor(() => expect(plantedField()).toHaveValue(yesterday));
    changePlantedDay('');
    changeOnServer(page, { boughtSeedling: undefined });
    reconnect();
    await waitFor(expectSeveralOrigins);

    await applyDetails(page);

    expect(plantedField()).toHaveFocus();
    expect(plantedField()).toHaveAccessibleDescription(
      'Elige el día en que se plantó'
    );
  });

  it('blocks the lot of a seedling and a sown crop without loading its list', async () => {
    const page = await openGardenWithCrops([
      SEEDLING,
      { ...SAVED_PEPPER, plantId: SEEDLING.plantId }
    ]);
    await chooseSelectTool(page);
    const tomatoes = screen.getAllByRole('button', { name: /^Tomate/ });
    tomatoes.forEach((tomato, index) => {
      fireEvent.click(tomato, { shiftKey: index > 0 });
    });
    await waitFor(() => expect(cardDay()).toBeEnabled());
    expectSeveralOrigins();

    expect(cardField(FIELD_LABELS.lot)).toHaveAccessibleDescription(
      'Un plantón de vivero no lleva lote de semillas'
    );
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('blocks the mark for the seeds of a hole', async () => {
    const page = await openGardenWithCrops(SAVED_SEEDS, {
      bedId: GARDEN_IDS.seedbed
    });
    await chooseSelectTool(page);
    await page.user.click(namedButton(/^Golpe de|^Albahaca/));
    expect(detailsCard()).toHaveTextContent('2 cultivos');
    await waitFor(() => expect(cardDay()).toBeEnabled());

    expect(markBox()).toBeDisabled();
    expect(markBox()).toHaveAccessibleDescription(ORIGIN_TEXTS.blockedHole);
  });

  it('shows no mark after a failed load and the saved one after retrying', async () => {
    const page = await openGardenWithCrops([SEEDLING, SAVED_PEPPER]);
    vi.mocked(getAllPlantInstancesByBeds).mockRejectedValueOnce(
      new ApiError('Server error', 500)
    );
    await chooseSelectTool(page);
    clickCrops(TOMATO_NAME);
    await screen.findByText('No se han podido cargar los datos del cultivo.');
    expect(queryOriginQuestion()).not.toBeInTheDocument();

    await page.user.click(
      within(detailsCard()).getByRole('button', { name: 'Reintentar' })
    );

    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(markBox()).toBeChecked();
  });

  it('names the data that the server rejects and keeps it in the draft', async () => {
    const page = await openGardenWithCrops([SAVED_TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await markPlantedOn(page, today);
    await applyDetails(page);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new ApiError('Validation failed', 400, {
        'items.0.boughtSeedling.plantedAt': 'must not be before sownAt'
      })
    );

    await saveChanges(page);

    await screen.findByText(
      `El servidor no acepta el día en que se plantó ${TOMATO_NAME}. Corrígelo y vuelve a guardar.`
    );
    expect(savePlantingButton()).toHaveTextContent('(1)');
    await waitFor(() => expect(markBox()).toBeEnabled());
    expect(plantedField()).toHaveValue(today);
  });
});
