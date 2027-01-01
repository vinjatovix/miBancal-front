import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  cardDay,
  correctDay,
  openGardenWithCrops,
  SAVED_TOMATO,
  saveChanges,
  saveSuccessfully,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../test-utils/cropOriginField';
import {
  isInactive,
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const { nextYear, threeWeeksAgo, today } = SOWING_DAYS;
const LOST_NOTICE =
  'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate Corazón de Buey: Día de siembra';

describe('LocationLayoutPage - correction of data that changed elsewhere', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  async function saveWithChangeElsewhere(
    sownAt: string,
    { clearsSelection = false } = {}
  ) {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await correctDay(page, threeWeeksAgo);
    expect(savePlantingButton()).toHaveTextContent('(2)');
    if (clearsSelection) {
      await page.user.click(namedButton(/^Limpiar/));
    }
    page.server.set(GARDEN_IDS.tomato, { ...SAVED_TOMATO, sownAt, version: 5 });
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new PreconditionFailedError()
    );
    await saveChanges(page);
    return page;
  }

  it('discards the lost correction, names it and saves only the rest', async () => {
    const page = await saveWithChangeElsewhere(today);

    expect(await screen.findAllByText(LOST_NOTICE)).not.toHaveLength(0);
    expect(savePlantingButton()).toHaveTextContent('(1)');
    vi.mocked(batchUpdatePlantInstances).mockClear();
    await saveSuccessfully(page);

    expect(vi.mocked(batchUpdatePlantInstances).mock.calls).toEqual([
      [
        {
          items: [{ id: GARDEN_IDS.pepper, version: 1, sownAt: threeWeeksAgo }]
        }
      ]
    ]);
    expect(page.server.get(GARDEN_IDS.tomato)?.sownAt).toBe(today);
  });

  it('discards the lost correction of crops that are no longer selected', async () => {
    await saveWithChangeElsewhere(today, { clearsSelection: true });

    expect(await screen.findAllByText(LOST_NOTICE)).not.toHaveLength(0);
    expect(savePlantingButton()).toHaveTextContent('(1)');
  });

  it('discards an applied future day when the sowing is confirmed elsewhere', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await correctDay(page, nextYear);
    page.server.set(GARDEN_IDS.tomato, {
      ...SAVED_TOMATO,
      sownHere: true,
      version: 5
    });
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new PreconditionFailedError()
    );

    await saveChanges(page);

    expect(await screen.findAllByText(LOST_NOTICE)).not.toHaveLength(0);
    expect(cardDay()).toHaveValue(SAVED_TOMATO.sownAt);
    expect(originOption(ORIGIN_NAMES.seed)).toBeChecked();
    expect(isInactive(savePlantingButton())).toBe(true);
  });

  it('keeps the correction with the new version when another data changed', async () => {
    const page = await saveWithChangeElsewhere(SAVED_TOMATO.sownAt);

    await waitFor(() => expect(savePlantingButton()).toBeEnabled());
    vi.mocked(batchUpdatePlantInstances).mockClear();
    await saveSuccessfully(page);

    expect(
      vi.mocked(batchUpdatePlantInstances).mock.calls[0][0].items
    ).toContainEqual({
      id: GARDEN_IDS.tomato,
      version: 5,
      sownAt: threeWeeksAgo
    });
    expect(screen.queryByText(LOST_NOTICE)).not.toBeInTheDocument();
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });
});
