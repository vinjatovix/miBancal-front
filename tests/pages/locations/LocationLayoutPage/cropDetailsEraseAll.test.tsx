import { waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  answerQuestion,
  ANSWERS,
  applyDetails,
  clickCrops,
  detailsCard,
  openGardenWithCrops,
  queryQuestion,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  stubTouchScreen,
  TOMATO_NAME,
  type GardenPage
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
  namedButton,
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const CROPS = [TOMATO_WITH_TEXTS, PEPPER_WITH_TEXTS];
const BOTH_IDS = [GARDEN_IDS.tomato, GARDEN_IDS.pepper];
const PENDING_HINT = 'Se borrará en todos al aplicar';
const MIXED_HINT = 'Varios valores';

async function eraseInAll({ user }: GardenPage, label: string): Promise<void> {
  await user.click(
    within(detailsCard()).getByRole('button', {
      name: `Borrar en todos: ${label}`
    })
  );
}

async function openWithBothCrops(): Promise<GardenPage> {
  const page = await openGardenWithCrops(CROPS);
  await selectCrops(page, TOMATO_NAME, 'Pimiento');
  await loadedCardField(FIELD_LABELS.notes);
  return page;
}

function expectSentToBoth(changes: object): void {
  expect(sentUpdates()).toHaveLength(BOTH_IDS.length);
  expect(sentUpdates()).toEqual(
    expect.arrayContaining(
      BOTH_IDS.map((id) => ({ id, version: 1, ...changes }))
    )
  );
}

describe('LocationLayoutPage - text erased in every selected crop', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each([
    [FIELD_LABELS.variety, { variety: null }],
    [FIELD_LABELS.notes, { notes: null }]
  ])('erases only that text in both crops: %s', async (label, sent) => {
    const page = await openWithBothCrops();

    await eraseInAll(page, label);
    expect(cardField(label)).toHaveAccessibleDescription(PENDING_HINT);
    await applyDetails(page);
    await saveSuccessfully(page);

    expectSentToBoth(sent);
    expect(await loadedCardField(label)).toHaveValue('');
    expect(cardField(label)).not.toHaveAccessibleDescription();
  });

  it('undoes and redoes the erasure in one step with the other changes', async () => {
    const page = await openWithBothCrops();
    await eraseInAll(page, FIELD_LABELS.notes);
    await changeCardField(FIELD_LABELS.variety, 'Rosa');
    await applyDetails(page);
    expect(savePlantingButton()).toHaveTextContent('(2)');

    await page.user.click(namedButton(/^Deshacer/));

    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
    for (const label of [FIELD_LABELS.variety, FIELD_LABELS.notes]) {
      expect(cardField(label)).toHaveAccessibleDescription(MIXED_HINT);
    }

    await page.user.click(namedButton(/^Rehacer/));
    await saveSuccessfully(page);

    expectSentToBoth({ variety: 'Rosa', notes: null });
  });

  it('asks before saving and erases when the answer is to apply', async () => {
    const page = await openWithBothCrops();
    await eraseInAll(page, FIELD_LABELS.notes);

    await saveChanges(page);
    expect(sentUpdates()).toEqual([]);
    await answerQuestion(page, ANSWERS.apply);

    await waitFor(() => expectSentToBoth({ notes: null }));
  });

  it('asks before changing the selection and keeps the texts when discarded', async () => {
    const page = await openWithBothCrops();
    await eraseInAll(page, FIELD_LABELS.notes);

    clickCrops(TOMATO_NAME);
    await answerQuestion(page, ANSWERS.discard);

    await waitFor(() =>
      expect(cardField(FIELD_LABELS.notes)).toHaveValue(TOMATO_WITH_TEXTS.notes)
    );
    expect(savePlantingButton()).toBeDisabled();
  });

  it('does not erase anything with an accidental space', async () => {
    const page = await openWithBothCrops();

    await page.user.type(cardField(FIELD_LABELS.notes), ' ');

    expect(cardField(FIELD_LABELS.notes)).toHaveValue('');
    expect(cardField(FIELD_LABELS.notes)).toHaveAccessibleDescription(
      MIXED_HINT
    );
    expect(
      within(detailsCard()).getByRole('button', { name: 'Aplicar' })
    ).toBeDisabled();
    clickCrops(TOMATO_NAME);
    expect(queryQuestion()).not.toBeInTheDocument();
  });

  it('erases from the panel of a touch screen', async () => {
    stubTouchScreen();
    const page = await openGardenWithCrops(CROPS);
    await page.user.click(namedButton('Cerrar catálogo de plantas'));
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await page.user.click(namedButton(/^2 cultivos/));
    await loadedCardField(FIELD_LABELS.notes);

    await eraseInAll(page, FIELD_LABELS.notes);
    await applyDetails(page);
    await saveSuccessfully(page);

    expectSentToBoth({ notes: null });
  });
});
