import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import {
  getAllSeedLotsByPlant,
  getSeedLot
} from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  answerQuestion,
  ANSWERS,
  applyDetails,
  openGardenWithCrops,
  saveChanges,
  selectCrops,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  cardField,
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
const LOADING_REASON = 'Espera a que carguen los datos del cultivo';
const WITHOUT_VARIETY =
  'Las copias no llevan variedad: no se han podido cargar los datos del cultivo.';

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

describe('LocationLayoutPage - duplicated crops', () => {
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

  it('copies the lot and the variety with the day of today, not the notes', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await loadedCardField(FIELD_LABELS.variety);

    await duplicate(page);
    const copies = await savedCopies(page);

    expect(copies).toEqual([
      expect.objectContaining({
        plantId: TOMATO.plantId,
        sownAt: SOWING_DAYS.today,
        seedLotId: LOT.id,
        variety: 'Raf'
      })
    ]);
    expect(copies[0]).not.toHaveProperty('notes');
    expect(screen.queryByText(WITHOUT_VARIETY)).not.toBeInTheDocument();
  });

  it('copies the corrected variety', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.variety, 'Rosa');

    await page.user.click(namedButton(DUPLICATE));
    await answerQuestion(page, ANSWERS.apply);
    await waitFor(() => expect(savePlantingButton()).toHaveTextContent('(2)'));

    expect(await savedCopies(page)).toEqual([
      expect.objectContaining({ variety: 'Rosa', seedLotId: LOT.id })
    ]);
  });

  it('blocks the button and the shortcut while the data loads', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    let finishLoading = (): void => undefined;
    vi.mocked(getAllPlantInstancesByBeds).mockReturnValueOnce(
      new Promise((resolve) => {
        finishLoading = () => resolve({ data: [TOMATO] });
      })
    );
    await selectCrops(page, TOMATO_NAME);

    expect(namedButton(DUPLICATE)).toHaveAttribute('aria-disabled', 'true');
    expect(namedButton(DUPLICATE)).toHaveAccessibleDescription(LOADING_REASON);
    await page.user.click(namedButton(DUPLICATE));
    await page.user.keyboard('{Control>}d{/Control}');
    expect(getSeedLot).not.toHaveBeenCalled();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');

    finishLoading();
    await waitFor(() =>
      expect(namedButton(DUPLICATE)).not.toHaveAttribute('aria-disabled')
    );
    await page.user.keyboard('{Control>}d{/Control}');
    await waitFor(() => expect(savePlantingButton()).toHaveTextContent('(1)'));
  });

  it('copies the day and the lot after a failed load and warns about the variety', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    vi.mocked(getAllPlantInstancesByBeds).mockRejectedValueOnce(
      new ApiError('Server error', 500)
    );
    await selectCrops(page, TOMATO_NAME);
    await screen.findByText('No se han podido cargar los datos del cultivo.');

    await duplicate(page);

    expect(screen.getAllByText(WITHOUT_VARIETY)).not.toHaveLength(0);
    const copies = await savedCopies(page);
    expect(copies).toEqual([
      expect.objectContaining({
        sownAt: SOWING_DAYS.today,
        seedLotId: LOT.id
      })
    ]);
    expect(copies[0]).not.toHaveProperty('variety');
  });

  it('copies the variety of a new crop from the draft', async () => {
    const page = await openGardenWithCrops([TOMATO]);
    await selectCrops(page, TOMATO_NAME);
    await loadedCardField(FIELD_LABELS.variety);
    await duplicate(page);
    await waitFor(() => expect(cardField(FIELD_LABELS.notes)).toHaveValue(''));
    await changeCardField(FIELD_LABELS.variety, 'Rosa');
    await changeCardField(FIELD_LABELS.notes, 'Con tutor');
    await applyDetails(page);

    await duplicate(page, 2);

    const [first, second] = await savedCopies(page);
    expect(first).toMatchObject({ variety: 'Rosa', notes: 'Con tutor' });
    expect(second).toMatchObject({ variety: 'Rosa', seedLotId: LOT.id });
    expect(second).not.toHaveProperty('notes');
  });
});
