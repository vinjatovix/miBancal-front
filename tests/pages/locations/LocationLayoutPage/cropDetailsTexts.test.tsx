import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAllSeedLotsByPlant,
  getSeedLot
} from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  applyDetails,
  detailsCard,
  openGardenWithCrops,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS,
  loadedCardField,
  PEPPER_WITH_TEXTS,
  TOMATO_WITH_TEXTS
} from '../../../test-utils/cropTextsPage';
import {
  restoreLayoutPage,
  savePlantingButton,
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

const SOWN_LOT = buildSeedLot({
  id: seedLotId(1),
  plantId: TOMATO_WITH_TEXTS.plantId,
  variety: 'Rosa'
});
const OTHER_LOT = buildSeedLot({
  id: seedLotId(2),
  plantId: TOMATO_WITH_TEXTS.plantId,
  variety: 'Marmande'
});
const CROPS = [TOMATO_WITH_TEXTS, PEPPER_WITH_TEXTS];

describe('LocationLayoutPage - variety, notes and seed lot of the crops', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([SOWN_LOT, OTHER_LOT]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('changes only the variety and keeps the notes of each crop', async () => {
    const page = await openGardenWithCrops(CROPS);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    expect(await loadedCardField(FIELD_LABELS.variety)).toHaveValue('');
    await changeCardField(FIELD_LABELS.variety, '  Cuerno de cabra ');
    await applyDetails(page);
    expect(savePlantingButton()).toHaveTextContent('(2)');

    await saveSuccessfully(page);

    expect(sentUpdates()).toHaveLength(2);
    expect(sentUpdates()).toEqual(
      expect.arrayContaining(
        [GARDEN_IDS.tomato, GARDEN_IDS.pepper].map((id) => ({
          id,
          version: 1,
          variety: 'Cuerno de cabra'
        }))
      )
    );
    for (const [name, { notes }] of [
      [TOMATO_NAME, TOMATO_WITH_TEXTS],
      ['Pimiento', PEPPER_WITH_TEXTS]
    ] as const) {
      await selectCrops(page, name);
      await waitFor(() =>
        expect(cardField(FIELD_LABELS.notes)).toHaveValue(notes)
      );
      expect(cardField(FIELD_LABELS.variety)).toHaveValue('Cuerno de cabra');
    }
  });

  it('erases the notes', async () => {
    const page = await openGardenWithCrops(CROPS);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.notes, '');
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, notes: null }
    ]);
    expect(await loadedCardField(FIELD_LABELS.notes)).toHaveValue('');
    expect(cardField(FIELD_LABELS.variety)).toHaveValue('Raf');
  });

  it('chooses another lot of the plant without changing the variety', async () => {
    const page = await openGardenWithCrops([
      { ...TOMATO_WITH_TEXTS, seedLotId: SOWN_LOT.id }
    ]);
    await selectCrops(page, TOMATO_NAME);
    expect(await loadedCardField(FIELD_LABELS.lot)).toHaveValue(SOWN_LOT.id);
    expect(vi.mocked(getAllSeedLotsByPlant).mock.calls[0][0]).toBe('plant-1');

    await changeCardField(FIELD_LABELS.lot, OTHER_LOT.id);
    await applyDetails(page);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, seedLotId: OTHER_LOT.id }
    ]);
    expect(await loadedCardField(FIELD_LABELS.lot)).toHaveValue(OTHER_LOT.id);
    expect(cardField(FIELD_LABELS.variety)).toHaveValue('Raf');
  });

  it('removes the lot of a crop', async () => {
    const page = await openGardenWithCrops([
      { ...TOMATO_WITH_TEXTS, seedLotId: SOWN_LOT.id }
    ]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.lot, '');
    await applyDetails(page);

    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, seedLotId: null }
    ]);
    expect(await loadedCardField(FIELD_LABELS.lot)).toHaveDisplayValue(
      'Sin lote'
    );
  });

  it('blocks the lot of different plants without reading any lots', async () => {
    const page = await openGardenWithCrops(CROPS);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await loadedCardField(FIELD_LABELS.variety);

    expect(cardField(FIELD_LABELS.lot)).toBeDisabled();
    expect(cardField(FIELD_LABELS.lot)).toHaveAccessibleDescription(
      'Elige cultivos de la misma planta para cambiar el lote'
    );
    expect(getAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('reads the lots again after a failure', async () => {
    vi.mocked(getAllSeedLotsByPlant).mockRejectedValueOnce(
      new ApiError('Server error', 500)
    );
    const page = await openGardenWithCrops(CROPS);
    await selectCrops(page, TOMATO_NAME);

    const failure = await within(detailsCard()).findByText(
      'Error al cargar lotes'
    );
    expect(cardField(FIELD_LABELS.lot)).toBeDisabled();
    expect(cardField(FIELD_LABELS.notes)).toBeEnabled();
    await page.user.click(
      within(detailsCard()).getByRole('button', { name: 'Reintentar' })
    );

    expect(await loadedCardField(FIELD_LABELS.lot)).toHaveDisplayValue(
      'Sin lote'
    );
    expect(failure).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Marmande/ })).toBeEnabled();
    expect(getSeedLot).not.toHaveBeenCalled();
  });
});
