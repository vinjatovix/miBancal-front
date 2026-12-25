import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answerQuestion,
  ANSWERS,
  cardDay,
  changeCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_CROPS,
  saveChanges,
  selectCrops,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const FINE_POINTER = '(pointer: fine)';
const EXIT_PATH = '/plants';

function stubChangingPointer(): () => void {
  const { matchMedia } = window;
  const pointer = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', (query: string) =>
    query === FINE_POINTER ? pointer : matchMedia(query)
  );
  return () => {
    pointer.matches = false;
    pointer.dispatchEvent(new Event('change'));
  };
}

async function openWithEmptyDayOnTouch(): Promise<GardenPage> {
  const changeToTouch = stubChangingPointer();
  const page = await openGardenWithCrops(SAVED_CROPS, {
    exits: [{ path: EXIT_PATH, element: null }]
  });
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay('');
  act(changeToTouch);
  expect(queryDetailsCard()).not.toBeInTheDocument();
  return page;
}

describe('LocationLayoutPage - unapplied details after a pointer change', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each<[string, (page: GardenPage) => Promise<void>]>([
    ['saving', saveChanges],
    [
      'leaving',
      ({ router }) =>
        act(async () => {
          await router?.navigate(EXIT_PATH);
        })
    ]
  ])(
    'opens the closed panel to show the error when %s',
    async (_way, interrupt) => {
      const page = await openWithEmptyDayOnTouch();

      await interrupt(page);
      await answerQuestion(page, ANSWERS.apply);

      expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
    }
  );
});
