import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import type { PlantInstanceResponse } from '../../../../src/types/PlantInstance/PlantInstance';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import {
  changeOnServer,
  lostNotices,
  reconnect,
  reloadWithTomatoChange,
  VERSION_ELSEWHERE
} from '../../../test-utils/changedElsewherePage';
import {
  answerQuestion,
  ANSWERS,
  applyDetails,
  cardDay,
  changeCardDay,
  correctDay,
  openGardenWithCrops,
  SAVED_NOTICE,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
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

const { threeWeeksAgo, today, yesterday } = SOWING_DAYS;
const PEPPER_NAME = 'Pimiento';
const EXIT_PATH = '/plants';
const EXIT_TEXT = 'PLANTS';
const UNDO = /^Deshacer/;
const REDO = /^Rehacer/;
const MINE = buildSeedLot({ id: seedLotId(1), variety: 'Rosa' });
const THEIRS = buildSeedLot({ id: seedLotId(2), variety: 'Marmande' });
const DAY_LOST = `${TOMATO_NAME}: Día de siembra`;
const NOTES_LOST = `${TOMATO_NAME}: Notas`;
const TOMATO_WITH_SAME_NOTES = {
  ...TOMATO_WITH_TEXTS,
  notes: PEPPER_WITH_TEXTS.notes
};

async function openTomato(): Promise<GardenPage> {
  const page = await openGardenWithCrops([TOMATO_WITH_TEXTS], {
    exits: [{ path: EXIT_PATH, element: <p>{EXIT_TEXT}</p> }]
  });
  await selectCrops(page, TOMATO_NAME);
  return page;
}

async function openBoth(
  tomato: PlantInstanceResponse = TOMATO_WITH_TEXTS
): Promise<GardenPage> {
  const page = await openGardenWithCrops([tomato, PEPPER_WITH_TEXTS]);
  await selectCrops(page, TOMATO_NAME, PEPPER_NAME);
  return page;
}

async function eraseNotesInEveryCrop({ user }: GardenPage): Promise<void> {
  await loadedCardField(FIELD_LABELS.notes);
  await user.click(namedButton('Borrar en todos: Notas'));
}

function rejectOldVersions({ server }: GardenPage): void {
  const save = vi.mocked(batchUpdatePlantInstances).getMockImplementation();
  vi.mocked(batchUpdatePlantInstances).mockImplementation(async (request) => {
    const isOld = request.items.some(
      ({ id, version }) => server.get(id)?.version !== version
    );
    if (isOld || !save) throw new PreconditionFailedError();
    return save(request);
  });
}

async function saveAndLoseConnection(page: GardenPage): Promise<void> {
  const save = vi.mocked(batchUpdatePlantInstances).getMockImplementation();
  vi.mocked(batchUpdatePlantInstances).mockImplementationOnce(
    async (request) => {
      if (!save) throw new Error('The garden is not served');
      const saved = await save(request);
      onlineManager.setOnline(false);
      return saved;
    }
  );
  await saveSuccessfully(page);
  vi.mocked(batchUpdatePlantInstances).mockClear();
}

describe('LocationLayoutPage - unapplied data that changed elsewhere', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([MINE, THEIRS]);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each([
    ['Día de siembra', threeWeeksAgo, { sownAt: today }, today],
    [FIELD_LABELS.lot, MINE.id, { seedLotId: THEIRS.id }, THEIRS.id],
    [FIELD_LABELS.variety, 'Rosa', { variety: 'Negra' }, 'Negra'],
    [FIELD_LABELS.notes, 'Con tutor', { notes: 'Podada' }, 'Podada'],
    [FIELD_LABELS.notes, '', { notes: 'Podada' }, 'Podada']
  ] as const)(
    'discards the only change and leaves nothing pending: %s "%s"',
    async (label, mine, theirs, shown) => {
      const page = await openTomato();
      if (label === 'Día de siembra') await changeCardDay(mine);
      else await changeCardField(label, mine);
      await reloadWithTomatoChange(page, theirs);
      expect(lostNotices()).toEqual([]);

      await applyDetails(page);

      expect(lostNotices()).toEqual([`${TOMATO_NAME}: ${label}`]);
      expect(
        label === 'Día de siembra' ? cardDay() : cardField(label)
      ).toHaveValue(shown);
      expect(savePlantingButton()).toBeDisabled();
      expect(namedButton(UNDO)).toBeDisabled();
      expect(sentUpdates()).toEqual([]);
    }
  );

  it('applies the day only to the crop that did not change', async () => {
    const page = await openBoth();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });

    await applyDetails(page);
    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(savePlantingButton()).toHaveTextContent('(1)');
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.pepper, version: 1, sownAt: threeWeeksAgo }
    ]);
    expect(page.server.get(GARDEN_IDS.tomato)?.sownAt).toBe(today);
  });

  it('erases only the notes that did not change with "Borrar en todos"', async () => {
    const page = await openBoth();
    await eraseNotesInEveryCrop(page);
    await reloadWithTomatoChange(page, { notes: 'Podada' });

    await applyDetails(page);
    expect(lostNotices()).toEqual([NOTES_LOST]);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.pepper, version: 1, notes: null }
    ]);
  });

  it('erases only the shared notes that did not become different', async () => {
    const page = await openBoth(TOMATO_WITH_SAME_NOTES);
    await changeCardField(FIELD_LABELS.notes, ' ');
    await reloadWithTomatoChange(page, { notes: 'Podada' });
    expect(cardField(FIELD_LABELS.notes)).toHaveValue('');
    expect(cardField(FIELD_LABELS.notes)).toHaveAccessibleDescription(
      'Se borrará en todos al aplicar'
    );

    await applyDetails(page);
    expect(lostNotices()).toEqual([NOTES_LOST]);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.pepper, version: 1, notes: null }
    ]);
  });

  it('applies the other data of the crop that changed', async () => {
    const page = await openTomato();
    await changeCardDay(threeWeeksAgo);
    await changeCardField(FIELD_LABELS.variety, 'Rosa');
    await reloadWithTomatoChange(page, { sownAt: today });

    await applyDetails(page);
    expect(lostNotices()).toEqual([DAY_LOST]);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: VERSION_ELSEWHERE, variety: 'Rosa' }
    ]);
  });

  it('says nothing when the other device wrote the same value', async () => {
    const page = await openTomato();
    await changeCardField(FIELD_LABELS.variety, ' Rosa ');
    await reloadWithTomatoChange(page, { variety: 'Rosa' });

    await applyDetails(page);

    expect(lostNotices()).toEqual([]);
    expect(cardField(FIELD_LABELS.variety)).toHaveValue('Rosa');
    expect(savePlantingButton()).toBeDisabled();
  });

  it('applies the change when only other data changed', async () => {
    const page = await openTomato();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, {});

    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: VERSION_ELSEWHERE,
        sownAt: threeWeeksAgo
      }
    ]);
  });

  it('undoes the applied part and keeps the data of the other device', async () => {
    const page = await openBoth();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });
    await applyDetails(page);

    await page.user.click(namedButton(UNDO));

    expect(savePlantingButton()).toBeDisabled();
    await selectCrops(page, PEPPER_NAME);
    expect(cardDay()).toHaveValue(yesterday);
    await selectCrops(page, TOMATO_NAME);
    expect(cardDay()).toHaveValue(today);
  });

  it.each([
    ['undoing', [UNDO]],
    ['undoing and redoing', [UNDO, REDO]]
  ])('does not take %s for a change elsewhere', async (_, steps) => {
    const page = await openTomato();
    await correctDay(page, threeWeeksAgo);
    await changeCardDay(today);
    for (const step of steps) await page.user.click(namedButton(step));

    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, sownAt: today }
    ]);
  });

  it('corrects again a correction that is not saved yet', async () => {
    const page = await openTomato();
    await correctDay(page, threeWeeksAgo);
    await changeCardDay(today);
    await reloadWithTomatoChange(page, {});

    await applyDetails(page);
    expect(lostNotices()).toEqual([]);
    await page.user.click(namedButton(UNDO));

    expect(cardDay()).toHaveValue(threeWeeksAgo);
    await saveSuccessfully(page);
    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.tomato,
        version: VERSION_ELSEWHERE,
        sownAt: threeWeeksAgo
      }
    ]);
  });

  it('does not take its own save for a change elsewhere when the reload did not arrive', async () => {
    const page = await openTomato();
    await correctDay(page, threeWeeksAgo);
    await saveAndLoseConnection(page);
    expect(cardDay()).toHaveValue(threeWeeksAgo);
    await changeCardDay(today);
    await reloadWithTomatoChange(page, {});

    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: VERSION_ELSEWHERE, sownAt: today }
    ]);
  });

  it('discards the change made after its own save when the other device changes it too', async () => {
    const page = await openTomato();
    await correctDay(page, threeWeeksAgo);
    await saveAndLoseConnection(page);
    await changeCardDay(today);
    await reloadWithTomatoChange(page, { sownAt: yesterday });

    await applyDetails(page);

    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(cardDay()).toHaveValue(yesterday);
    expect(savePlantingButton()).toBeDisabled();
  });

  it('corrects again the lot chosen for a rejected one', async () => {
    const other = buildSeedLot({ id: seedLotId(3), variety: 'Pera' });
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([MINE, THEIRS, other]);
    const page = await openTomato();
    await changeCardField(FIELD_LABELS.lot, MINE.id);
    await applyDetails(page);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new ApiError('Validation failed', 400, {
        'items.0.seedLotId': 'is not available'
      })
    );
    await saveChanges(page);
    const dialog = within(await screen.findByRole('dialog'));
    await waitFor(() =>
      expect(dialog.getByRole('option', { name: /^Marmande/ })).toBeEnabled()
    );
    await page.user.selectOptions(
      dialog.getByLabelText(TOMATO_NAME),
      THEIRS.id
    );
    await page.user.click(dialog.getByRole('button', { name: 'Aplicar' }));
    vi.mocked(batchUpdatePlantInstances).mockClear();

    await changeCardField(FIELD_LABELS.lot, other.id);
    await applyDetails(page);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([]);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, seedLotId: other.id }
    ]);
  });

  it('applies the day although the changed crop would not admit it', async () => {
    const page = await openBoth();
    await changeCardDay(today);
    changeOnServer(page, { germinatedAt: threeWeeksAgo });
    await reloadWithTomatoChange(page, { sownAt: threeWeeksAgo });

    await applyDetails(page);
    expect(cardDay()).not.toHaveAccessibleDescription(/no puede ser posterior/);
    await saveSuccessfully(page);

    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.pepper, version: 1, sownAt: today }
    ]);
  });

  it('saves only the rest from the question', async () => {
    const page = await openBoth();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.apply);
    await screen.findByText(SAVED_NOTICE);

    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.pepper, version: 1, sownAt: threeWeeksAgo }
    ]);
  });

  it('saves nothing from the question when everything is discarded', async () => {
    const page = await openTomato();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.apply);

    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(savePlantingButton()).toBeDisabled();
    expect(sentUpdates()).toEqual([]);
  });

  it('changes the selection from the question and keeps the rest', async () => {
    const page = await openBoth();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });

    await selectCrops(page, TOMATO_NAME);
    await answerQuestion(page, ANSWERS.apply);

    expect(lostNotices()).toEqual([DAY_LOST]);
    expect(cardDay()).toHaveValue(today);
    expect(savePlantingButton()).toHaveTextContent('(1)');
  });

  it('leaves from the question when everything is discarded', async () => {
    const page = await openTomato();
    await changeCardDay(threeWeeksAgo);
    await reloadWithTomatoChange(page, { sownAt: today });

    await act(async () => {
      await page.router?.navigate(EXIT_PATH);
    });
    await answerQuestion(page, ANSWERS.apply);

    expect(await screen.findByText(EXIT_TEXT)).toBeInTheDocument();
    expect(sentUpdates()).toEqual([]);
  });

  it('does not overwrite when it is saved before the new data arrives', async () => {
    const page = await openTomato();
    rejectOldVersions(page);
    await changeCardDay(threeWeeksAgo);
    const load = vi.mocked(getAllPlantInstancesByBeds).getMockImplementation();
    let deliver = (): void => undefined;
    const delivery = new Promise<void>((resolve) => {
      deliver = resolve;
    });
    vi.mocked(getAllPlantInstancesByBeds).mockImplementation(
      async (...request) => {
        await delivery;
        if (!load) throw new Error('The garden is not served');
        return load(...request);
      }
    );
    changeOnServer(page, { sownAt: today });
    reconnect();
    await waitFor(() => expect(cardDay()).toBeDisabled());

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.apply);
    deliver();

    await waitFor(() => expect(lostNotices()).toEqual([DAY_LOST]));
    await waitFor(() => expect(cardDay()).toHaveValue(today));
    expect(page.server.get(GARDEN_IDS.tomato)?.sownAt).toBe(today);
    expect(savePlantingButton()).toBeDisabled();
  });
});
