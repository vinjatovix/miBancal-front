import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  answerQuestion,
  ANSWERS,
  openGardenWithCrops,
  SAVED_NOTICE,
  saveChanges,
  selectCrops,
  sentUpdates,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS,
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

const LOT = buildSeedLot({ id: seedLotId(1) });

describe('LocationLayoutPage - unapplied variety, notes or seed lot', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([LOT]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each([
    [FIELD_LABELS.variety, 'Rosa', { variety: 'Rosa' }],
    [FIELD_LABELS.notes, 'Con tutor', { notes: 'Con tutor' }],
    [FIELD_LABELS.lot, LOT.id, { seedLotId: LOT.id }]
  ])(
    'asks before saving with a changed field: %s',
    async (label, value, sent) => {
      const page = await openGardenWithCrops([TOMATO_WITH_TEXTS]);
      await selectCrops(page, TOMATO_NAME);
      await changeCardField(label, value);

      await saveChanges(page);
      expect(sentUpdates()).toEqual([]);
      await answerQuestion(page, ANSWERS.apply);

      await screen.findByText(SAVED_NOTICE);
      expect(sentUpdates()).toEqual([
        { id: GARDEN_IDS.tomato, version: 1, ...sent }
      ]);
    }
  );

  it('forgets every changed field when it is discarded', async () => {
    const page = await openGardenWithCrops([TOMATO_WITH_TEXTS]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.variety, 'Rosa');
    await changeCardField(FIELD_LABELS.notes, 'Con tutor');

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.discard);

    expect(cardField(FIELD_LABELS.variety)).toHaveValue('Raf');
    expect(cardField(FIELD_LABELS.notes)).toHaveValue('Junto al muro');
    expect(savePlantingButton()).toBeDisabled();
    expect(sentUpdates()).toEqual([]);
  });
});
