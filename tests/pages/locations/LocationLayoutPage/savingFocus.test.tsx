import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { buildPlantInstance } from '../../../fixtures/plantInstances/buildPlantInstance';
import {
  createDeferred,
  type Deferred
} from '../../../test-utils/createDeferred';
import {
  cardDay,
  cropNode,
  detailsCard,
  openGardenWithCrops,
  SAVED_NOTICE,
  SAVED_TOMATO,
  selectCrops,
  sentUpdates,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../test-utils/cropOriginField';
import {
  changePlantedDay,
  clickMark,
  estimatedBox,
  plantedField
} from '../../../test-utils/cropSeedlingPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS,
  PEPPER_WITH_TEXTS,
  TOMATO_WITH_TEXTS
} from '../../../test-utils/cropTextsPage';
import {
  groundBed,
  namedButton,
  restoreLayoutPage,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import { sowBasil } from '../../../test-utils/planChangeWays';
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const { threeWeeksAgo, yesterday } = SOWING_DAYS;
const SAVING = 'Espera a que se guarde el plano';
const NEW_CROP_NAME = 'Albahaca';
const TOMATO_SEEDLING = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday }
};

type Control = readonly [name: string, find: () => HTMLElement];

const COMMON_CONTROLS: readonly Control[] = [
  ['the sowing day', cardDay],
  ['the origin', () => originOption(ORIGIN_NAMES.other)],
  ['the lot', () => cardField(FIELD_LABELS.lot)],
  ['the variety', () => cardField(FIELD_LABELS.variety)],
  ['the notes', () => cardField(FIELD_LABELS.notes)]
];

const SEEDLING_CONTROLS: readonly Control[] = [
  ['the planting day', plantedField],
  ['the estimated mark', estimatedBox]
];

type SaveRequest =
  typeof batchUpdatePlantInstances | typeof batchPlacePlantInstances;

function holdRequest(request: SaveRequest): Deferred<void> {
  const answer = vi.mocked(request).getMockImplementation() as (
    payload: unknown
  ) => ReturnType<typeof request>;
  const gate = createDeferred<void>();
  vi.mocked(request).mockImplementation(async (payload: unknown) => {
    await gate.promise;
    return answer(payload);
  });
  return gate;
}

function delay(request: SaveRequest): () => void {
  const gate = holdRequest(request);
  return () => gate.resolve();
}

function servePlacedCrops({ server }: GardenPage): void {
  vi.mocked(batchPlacePlantInstances).mockImplementation(
    async ({ bedId, items }) => {
      const data = items.map(
        ({ id, plantId, position, sownAt, boughtSeedling }) =>
          buildPlantInstance({
            id,
            plantId,
            position,
            sownAt,
            bedId,
            version: 1,
            ...(boughtSeedling && {
              boughtSeedling: { plantedAt: boughtSeedling.plantedAt }
            })
          })
      );
      for (const crop of data) server.set(crop.id, crop);
      return { data };
    }
  );
}

function pressDeletionKeys(): void {
  for (const key of ['Backspace', 'Delete']) {
    pressKey(key, {}, document.activeElement ?? document.body);
  }
}

function expectWorkingFocusOn(control: HTMLElement): void {
  expect(control).toBeInTheDocument();
  expect(control).toBeEnabled();
  expect(control).toHaveFocus();
}

async function saveFrom(
  control: HTMLElement,
  finishSaving: () => void
): Promise<void> {
  act(() => control.focus());
  pressKey('s', { metaKey: true }, control);
  await waitFor(() => expect(cardDay()).toHaveAccessibleDescription(SAVING));
  expectWorkingFocusOn(control);
  pressDeletionKeys();
  finishSaving();
  await screen.findByText(SAVED_NOTICE);
}

function expectNothingDeleted(cropName: string): void {
  pressDeletionKeys();
  expect(cropNode(cropName)).toBeInTheDocument();
  expect(namedButton(/^Guardar cambios/)).toBeDisabled();
}

async function placeCrop(page: GardenPage): Promise<void> {
  servePlacedCrops(page);
  await showCatalog(page.user);
  await page.user.click(namedButton(`Sembrar ${NEW_CROP_NAME}`));
  setDay(threeWeeksAgo);
  tapAt({ x: 50, y: 100 });
  await selectCrops(page, NEW_CROP_NAME);
}

const PLAN_CONTROLS: readonly Control[] = [
  ['the save button', () => namedButton(/^(Guardar cambios|Guardando)/)],
  ['the undo button', () => namedButton('Deshacer')],
  ['a bed', groundBed]
];

const OUTCOMES = [
  {
    outcome: 'a successful save',
    end: (gate: Deferred<void>) => gate.resolve(),
    notice: () => screen.findByText(SAVED_NOTICE)
  },
  {
    outcome: 'a failed save',
    end: (gate: Deferred<void>) =>
      gate.reject(new TypeError('Failed to fetch')),
    notice: () => screen.findByRole('alert')
  }
];

describe.each(OUTCOMES)(
  'LocationLayoutPage - focus of the plan after $outcome',
  ({ end, notice }) => {
    beforeEach(() => {
      stubLayoutPage();
      freezeToday();
    });

    afterEach(() => {
      vi.useRealTimers();
      restoreLayoutPage();
    });

    it.each(PLAN_CONTROLS)('stays on %s', async (_name, find) => {
      const page = await openGardenWithCrops();
      servePlacedCrops(page);
      await sowBasil(page.user);
      const gate = holdRequest(batchPlacePlantInstances);
      const control = find();
      act(() => control.focus());

      pressKey('s', { metaKey: true }, control);
      await waitFor(() => expect(batchPlacePlantInstances).toHaveBeenCalled());
      expectWorkingFocusOn(control);
      end(gate);
      await notice();

      expectWorkingFocusOn(control);
    });
  }
);

describe('LocationLayoutPage - focus of the card while the plan is saved', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each(COMMON_CONTROLS)(
    'stays on %s of a saved crop',
    async (_name, find) => {
      const page = await openGardenWithCrops();
      await selectCrops(page, TOMATO_NAME);
      await changeCardField(FIELD_LABELS.variety, 'Raf');
      const control = find();

      await saveFrom(control, delay(batchUpdatePlantInstances));

      expectWorkingFocusOn(control);
      expectNothingDeleted(TOMATO_NAME);
    }
  );

  it.each(SEEDLING_CONTROLS)(
    'stays on %s of a saved seedling',
    async (_name, find) => {
      const page = await openGardenWithCrops([TOMATO_SEEDLING]);
      await selectCrops(page, TOMATO_NAME);
      await changeCardField(FIELD_LABELS.variety, 'Raf');
      const control = find();

      await saveFrom(control, delay(batchUpdatePlantInstances));

      expectWorkingFocusOn(control);
      expectNothingDeleted(TOMATO_NAME);
    }
  );

  it.each([
    ...COMMON_CONTROLS.filter(([name]) => name !== 'the lot'),
    ...SEEDLING_CONTROLS
  ])(
    'stays on %s of a seedling that has just been placed',
    async (_name, find) => {
      const page = await openGardenWithCrops([]);
      await placeCrop(page);
      await clickMark(page);
      changePlantedDay(yesterday);
      const control = find();

      await saveFrom(control, delay(batchPlacePlantInstances));

      expectWorkingFocusOn(control);
      expectNothingDeleted(NEW_CROP_NAME);
    }
  );

  it('ignores what is written or chosen while it is saved', async () => {
    const page = await openGardenWithCrops([TOMATO_SEEDLING]);
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.notes, 'Con tutor');
    const finishSaving = delay(batchUpdatePlantInstances);
    const notes = cardField(FIELD_LABELS.notes);
    act(() => notes.focus());
    pressKey('s', { metaKey: true }, notes);
    await waitFor(() => expect(notes).toHaveAccessibleDescription(SAVING));

    await page.user.keyboard('x{Backspace}');
    await page.user.click(estimatedBox());
    await page.user.click(originOption(ORIGIN_NAMES.other));

    expect(notes).toHaveValue('Con tutor');
    expect(estimatedBox()).not.toBeChecked();
    expect(originOption(ORIGIN_NAMES.boughtSeedling)).toBeChecked();
    finishSaving();
    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, notes: 'Con tutor' }
    ]);
    expect(namedButton(/^Guardar cambios/)).toBeDisabled();
  });

  it('goes to the text when the button that erases it disappears', async () => {
    const page = await openGardenWithCrops([
      TOMATO_WITH_TEXTS,
      PEPPER_WITH_TEXTS
    ]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await page.user.click(
      await within(detailsCard()).findByRole('button', {
        name: 'Borrar en todos: Notas'
      })
    );
    const finishSaving = delay(batchUpdatePlantInstances);

    pressKey('s', { metaKey: true }, document.activeElement ?? document.body);
    await waitFor(() => expect(cardDay()).toHaveAccessibleDescription(SAVING));

    expectWorkingFocusOn(cardField(FIELD_LABELS.notes));
    finishSaving();
    await screen.findByText(SAVED_NOTICE);
    expectWorkingFocusOn(cardField(FIELD_LABELS.notes));
    expectNothingDeleted(TOMATO_NAME);
  });

  it('keeps the focus on the button that erases another text', async () => {
    const page = await openGardenWithCrops([
      TOMATO_WITH_TEXTS,
      PEPPER_WITH_TEXTS
    ]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await changeCardField(FIELD_LABELS.variety, 'Raf');
    const button = within(detailsCard()).getByRole('button', {
      name: 'Borrar en todos: Notas'
    });

    await saveFrom(button, delay(batchUpdatePlantInstances));

    expectWorkingFocusOn(button);
    expectNothingDeleted(TOMATO_NAME);
    expectNothingDeleted('Pimiento');
  });
});
