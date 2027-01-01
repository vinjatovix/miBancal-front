import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateLocationLayout } from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { createDeferred } from '../../../test-utils/createDeferred';
import { openGardenWithCrops } from '../../../test-utils/cropDetailsPage';
import { emulateMobile } from '../../../test-utils/emulateMobile';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  selectPepper,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  dragGroundBed,
  POSITION_GARDEN,
  sowBasil
} from '../../../test-utils/planChangeWays';
import { pendingCount } from '../../../test-utils/planSnapshot';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    updateLocationLayout: vi.fn()
  };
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

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];
type SaveRequest = (...args: never[]) => Promise<unknown>;

const IN_PROGRESS = 'Guardando… Puedes mirar el plano, pero no cambiarlo';
const SLOW = 'Está tardando por la conexión. No cierres la página';
const STRIP_MS = 400;
const SLOW_MS = 10_000;
const ONE_LEFT = 'Se ha guardado una parte. Queda 1 cambio sin guardar';

async function openSowing(): Promise<User> {
  const { user } = await openGardenWithCrops();
  await sowBasil(user);
  return user;
}

async function openPositioning(): Promise<User> {
  vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  const { user } = await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN
  });
  dragGroundBed();
  return user;
}

const SAVES = [
  { mode: 'sowing', open: openSowing, request: batchPlacePlantInstances },
  { mode: 'positioning', open: openPositioning, request: updateLocationLayout }
];

const SCREENS = [
  { screenName: 'desktop', show: () => undefined },
  {
    screenName: 'fullscreen',
    show: () => fireEvent.click(namedButton('Pantalla completa'))
  }
];

function strip(): HTMLElement {
  const region = document.querySelector<HTMLElement>('.layout-plan-notice');
  if (!region) throw new Error('The plan has no live region');
  return region;
}

function announcements(): readonly string[] {
  const texts: string[] = [];
  const region = strip();
  new MutationObserver(() => {
    texts.push(region.textContent);
  }).observe(region, { childList: true, characterData: true, subtree: true });
  return texts;
}

function startSaving(request: SaveRequest): () => Promise<void> {
  const answer = createDeferred<never>();
  vi.mocked(request).mockReturnValue(answer.promise);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  pressKey('s', { ctrlKey: true });
  return () => act(async () => answer.reject(new TypeError('Failed to fetch')));
}

async function wait(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

function openTab(name: string): void {
  fireEvent.click(screen.getByRole('tab', { name }));
}

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

describe.each(SAVES)(
  'LocationLayoutPage - notice while $mode is saved',
  ({ open, request }) => {
    it.each(SCREENS)(
      'shows that it is being saved in $screenName',
      async ({ show }) => {
        await open();
        show();
        startSaving(request);

        await wait(STRIP_MS - 1);
        expect(strip()).toBeEmptyDOMElement();
        await wait(1);

        expect(strip()).toHaveTextContent(IN_PROGRESS);
      }
    );

    it('shows that it is being saved on a mobile', async () => {
      emulateMobile();
      await open();
      startSaving(request);

      await wait(STRIP_MS);

      expect(strip()).toHaveTextContent(IN_PROGRESS);
    });

    it('announces each situation once', async () => {
      await open();
      const texts = announcements();
      const failSave = startSaving(request);

      await wait(STRIP_MS);
      await wait(SLOW_MS);
      await failSave();
      await wait(1);

      expect(strip()).toHaveAttribute('aria-live', 'polite');
      expect(texts).toEqual([IN_PROGRESS, SLOW, '']);
    });

    it('keeps counting the time while the weather is looked at', async () => {
      await open();
      startSaving(request);
      await wait(SLOW_MS - 1);

      openTab('Clima');
      openTab('Plano');
      expect(strip()).toHaveTextContent(IN_PROGRESS);
      await wait(1);

      expect(strip()).toHaveTextContent(SLOW);
    });
  }
);

describe('LocationLayoutPage - plan saved in part', () => {
  it('tells how many changes are left and the reason', async () => {
    const user = await openSowing();
    await selectPepper(user);
    await user.selectOptions(
      screen.getByRole('combobox', { name: /^Estado de/ }),
      'growing'
    );
    expect(pendingCount()).toBe(2);
    vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(
      new TypeError('Failed to fetch')
    );

    pressKey('s', { ctrlKey: true });

    const notice = await screen.findByRole('alert');
    expect(notice).toHaveTextContent(ONE_LEFT);
    expect(notice).toHaveTextContent(
      'No se ha podido guardar la distribución.'
    );
    await waitFor(() => expect(pendingCount()).toBe(1));
  });
});
