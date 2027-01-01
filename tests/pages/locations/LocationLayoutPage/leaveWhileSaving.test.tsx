import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ProtectedRoute from '../../../../src/components/auth/ProtectedRoute';
import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationLayout,
  updateLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { notifySessionPurged } from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import {
  buildGroundBed,
  buildInteractionGarden
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildLayoutCrop } from '../../../fixtures/locations/buildLocationLayout';
import {
  buildSeedLot,
  seedLotId
} from '../../../fixtures/seedLots/buildSeedLot';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  applyDetails,
  openGardenWithCrops,
  SAVED_CROPS,
  SAVED_NOTICE,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  changeCardField,
  FIELD_LABELS,
  TOMATO_WITH_TEXTS
} from '../../../test-utils/cropTextsPage';
import {
  openInteractionPage,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  dragGroundBed,
  POSITION_GARDEN,
  sowBasil
} from '../../../test-utils/planChangeWays';
import { pendingCount } from '../../../test-utils/planSnapshot';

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
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

type Page = Awaited<ReturnType<typeof openInteractionPage>>;
type SaveRequest = (...args: never[]) => Promise<unknown>;

const JOURNAL = { path: '/journal', element: <p>DIARIO</p> };
const LOGIN = { path: '/login', element: <p>ACCESO</p> };
const LEAVE_QUESTION =
  'El plano aún se está guardando. Si sales y falla, perderás los cambios';
const WAIT = 'Esperar';
const LEAVE_NOW = 'Salir ahora';
const SAVED_OUTDATED = 'Guardado, pero no hemos podido actualizar el plano';
const POSITION_SAVED = 'Cambios guardados.';
const PENDING_OUTDATED =
  'No hemos podido actualizar el plano. Tus cambios siguen aquí';
const NO_NETWORK = new TypeError('Failed to fetch');
const PATH = '/locations/loc-1/layout';
const REJECTED_LOT = buildSeedLot({ id: seedLotId(1), variety: 'Rosa' });

async function openSowing(): Promise<Page> {
  const page = await openGardenWithCrops(SAVED_CROPS, { exits: [JOURNAL] });
  await sowBasil(page.user);
  return page;
}

async function openPositioning(): Promise<Page> {
  vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  const page = await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN,
    exits: [JOURNAL]
  });
  dragGroundBed();
  return page;
}

const SAVES = [
  {
    mode: 'sowing',
    open: openSowing,
    request: batchPlacePlantInstances,
    answer: { data: [] },
    savedText: SAVED_NOTICE
  },
  {
    mode: 'positioning',
    open: openPositioning,
    request: updateLocationLayout,
    answer: { layout: POSITION_GARDEN, etag: '"9"' },
    savedText: POSITION_SAVED
  }
];

const MOMENTS_OF_EXIT = [0, 4, 8, 12, 16, 20];

async function holdSave(request: SaveRequest) {
  const gate = createDeferred<unknown>();
  vi.mocked(request as SaveRequest).mockReturnValue(gate.promise);
  pressKey('s', { ctrlKey: true });
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  return {
    release: gate.resolve,
    succeed: (answer: unknown) => act(async () => gate.resolve(answer)),
    fail: (reason: unknown = NO_NETWORK) => act(async () => gate.reject(reason))
  };
}

async function goToJournal({ router }: Page): Promise<void> {
  await act(async () => {
    await router?.navigate(JOURNAL.path);
  });
}

async function openTab({ user }: Page, name: string): Promise<void> {
  await user.click(screen.getByRole('tab', { name }));
}

function questions(): readonly HTMLElement[] {
  return [
    ...screen.queryAllByRole('alertdialog'),
    ...screen.queryAllByRole('dialog')
  ];
}

function answerButton(name: string | RegExp): HTMLElement {
  return within(screen.getByRole('alertdialog')).getByRole('button', { name });
}

function toastMessages(): readonly string[] {
  return toastStore.getSnapshot().map(({ message }) => message);
}

function pathOf({ router }: Page): string | undefined {
  return router?.state.location.pathname;
}

function closesTabWithWarning(): boolean {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(() => {
  stubLayoutPage();
  vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([]);
});

afterEach(() => {
  onlineManager.setOnline(true);
  restoreLayoutPage();
});

describe.each(SAVES)(
  'LocationLayoutPage - leaving while $mode is saved',
  ({ open, request, answer, savedText }) => {
    it('asks and suggests waiting', async () => {
      const page = await open();
      await holdSave(request);

      await goToJournal(page);

      expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(
        LEAVE_QUESTION
      );
      expect(answerButton(WAIT)).toHaveFocus();
      expect(pathOf(page)).toBe(PATH);
    });

    it.each([
      ['the button', () => fireEvent.click(answerButton(WAIT))],
      ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })]
    ])('stays in the plan with %s', async (_name, stay) => {
      const page = await open();
      const { succeed } = await holdSave(request);
      await goToJournal(page);

      stay();
      await waitFor(() => expect(questions()).toHaveLength(0));
      await succeed(answer);

      expect(await screen.findByText(savedText)).toBeInTheDocument();
      expect(pathOf(page)).toBe(PATH);
    });

    it('leaves at once and tells the result on the new page', async () => {
      const page = await open();
      const { succeed } = await holdSave(request);
      await goToJournal(page);

      fireEvent.click(answerButton(LEAVE_NOW));
      expect(await screen.findByText('DIARIO')).toBeInTheDocument();
      await succeed(answer);

      await waitFor(() => expect(pathOf(page)).toBe(JOURNAL.path));
      expect(page.queryClient.isMutating()).toBe(0);
      await waitFor(() => expect(toastMessages()).toContain(savedText));
    });

    it('leaves by itself when the save ends well', async () => {
      const page = await open();
      const { succeed } = await holdSave(request);
      await goToJournal(page);

      await succeed(answer);

      expect(await screen.findByText('DIARIO')).toBeInTheDocument();
      expect(questions()).toHaveLength(0);
    });

    it.each(MOMENTS_OF_EXIT)(
      'leaves by itself when it is asked %i steps after the answer',
      async (steps) => {
        const page = await open();
        const { release } = await holdSave(request);

        await act(async () => {
          release(answer);
          for (let step = 0; step < steps; step += 1) await Promise.resolve();
          void page.router?.navigate(JOURNAL.path);
        });

        expect(await screen.findByText('DIARIO')).toBeInTheDocument();
        expect(questions()).toHaveLength(0);
      }
    );

    it('leaves by itself when the plan cannot be read again', async () => {
      const page = await open();
      const { succeed } = await holdSave(request);
      vi.mocked(getLocationLayout).mockRejectedValue(NO_NETWORK);
      await goToJournal(page);

      await succeed(answer);

      expect(await screen.findByText('DIARIO')).toBeInTheDocument();
    });

    it('asks about the unsaved changes when the save fails', async () => {
      const page = await open();
      const { fail } = await holdSave(request);
      await goToJournal(page);

      await fail();

      await waitFor(() =>
        expect(answerButton(/^Descartar/)).toBeInTheDocument()
      );
      expect(questions()).toHaveLength(1);
      expect(pathOf(page)).toBe(PATH);
      fireEvent.click(answerButton(/^Descartar/));
      expect(await screen.findByText('DIARIO')).toBeInTheDocument();
    });

    it('opens the weather without asking', async () => {
      const page = await open();
      await holdSave(request);

      await openTab(page, 'Clima');

      expect(screen.getByRole('tab', { name: 'Clima' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(questions()).toHaveLength(0);
    });

    it('warns before closing the browser only until it is saved', async () => {
      await open();
      const { succeed } = await holdSave(request);
      expect(closesTabWithWarning()).toBe(true);

      await succeed(answer);

      await waitFor(() => expect(closesTabWithWarning()).toBe(false));
    });

    it('keeps the changes when it fails with the weather open', async () => {
      const page = await open();
      const { fail } = await holdSave(request);
      await openTab(page, 'Clima');
      await fail();
      await screen.findByRole('alert');

      await openTab(page, 'Plano');
      expect(questions()).toHaveLength(0);
      expect(closesTabWithWarning()).toBe(true);
    });

    it('asks to leave from the weather after a failed save', async () => {
      const page = await open();
      const { fail } = await holdSave(request);
      await openTab(page, 'Clima');
      await fail();
      await screen.findByRole('alert');

      await goToJournal(page);

      expect(answerButton(/^Descartar/)).toBeInTheDocument();
    });
  }
);

describe('LocationLayoutPage - leaving with the sowing saved and the plan not read', () => {
  it('does not ask when the plan could not be read', async () => {
    const page = await openSowing();
    const { succeed } = await holdSave(batchPlacePlantInstances);
    vi.mocked(getLocationLayout).mockRejectedValue(NO_NETWORK);
    await succeed({ data: [] });
    await screen.findByText(SAVED_OUTDATED);
    expect(closesTabWithWarning()).toBe(false);

    await goToJournal(page);

    expect(pathOf(page)).toBe(JOURNAL.path);
  });

  it('does not ask while the plan is being read', async () => {
    const page = await openSowing();
    const { succeed } = await holdSave(batchPlacePlantInstances);
    vi.mocked(getLocationLayout).mockReturnValue(
      createDeferred<LocationLayoutWithMeta>().promise
    );
    await succeed({ data: [] });
    expect(closesTabWithWarning()).toBe(false);

    await goToJournal(page);

    expect(pathOf(page)).toBe(JOURNAL.path);
  });

  it('completes the exit without waiting for the plan', async () => {
    const page = await openSowing();
    const { succeed } = await holdSave(batchPlacePlantInstances);
    vi.mocked(getLocationLayout).mockReturnValue(
      createDeferred<LocationLayoutWithMeta>().promise
    );
    await goToJournal(page);

    await succeed({ data: [] });

    expect(await screen.findByText('DIARIO')).toBeInTheDocument();
  });

  it('completes the exit when nothing is left because of someone else', async () => {
    const page = await openPositioning();
    const { fail } = await holdSave(updateLocationLayout);
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: { ...POSITION_GARDEN, placedBeds: [] },
      etag: '"9"'
    });
    await goToJournal(page);

    await fail(new PreconditionFailedError());

    expect(await screen.findByText('DIARIO')).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - nothing left to save with the question open', () => {
  async function askAfterFailedReload(
    page: Page,
    request: SaveRequest
  ): Promise<void> {
    const { fail } = await holdSave(request);
    vi.mocked(getLocationLayout).mockRejectedValueOnce(NO_NETWORK);
    await fail(new PreconditionFailedError());
    await screen.findByText(PENDING_OUTDATED);
    await goToJournal(page);
    expect(answerButton(/^Descartar/)).toBeInTheDocument();
  }

  function recoverConnection(): void {
    act(() => onlineManager.setOnline(false));
    act(() => onlineManager.setOnline(true));
  }

  it('leaves when the plan shows that the sowing was saved', async () => {
    const page = await openSowing();
    await askAfterFailedReload(page, batchPlacePlantInstances);
    const [{ items }] = vi.mocked(batchPlacePlantInstances).mock.calls[0];
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: buildInteractionGarden({
        placedBeds: [
          buildGroundBed(
            items.map(({ id, plantId, position }) =>
              buildLayoutCrop({ id, plantId, position })
            )
          )
        ]
      }),
      etag: '"9"'
    });

    recoverConnection();

    expect(await screen.findByText('DIARIO')).toBeInTheDocument();
  });

  it('leaves when someone else deleted the moved bed', async () => {
    const page = await openPositioning();
    await askAfterFailedReload(page, updateLocationLayout);
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: { ...POSITION_GARDEN, placedBeds: [] },
      etag: '"9"'
    });

    recoverConnection();

    expect(await screen.findByText('DIARIO')).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - other windows while leaving', () => {
  it('asks for another lot only after staying in the plan', async () => {
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([REJECTED_LOT]);
    const page = await openGardenWithCrops([TOMATO_WITH_TEXTS], {
      exits: [JOURNAL]
    });
    await selectCrops(page, TOMATO_NAME);
    await changeCardField(FIELD_LABELS.lot, REJECTED_LOT.id);
    await applyDetails(page);
    const { fail } = await holdSave(batchUpdatePlantInstances);
    await goToJournal(page);

    await fail(
      new ApiError('Validation failed', 400, {
        'items.0.seedLotId': 'is not available'
      })
    );
    await waitFor(() => expect(answerButton(/^Descartar/)).toBeInTheDocument());
    expect(questions()).toHaveLength(1);
    fireEvent.click(answerButton('Continuar editando'));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(questions()).toHaveLength(1);
    expect(pendingCount()).toBe(1);
  });

  it('reaches the login page when the session ends', async () => {
    const page = await openInteractionPage({
      page: (
        <ProtectedRoute>
          <LocationLayoutPage />
        </ProtectedRoute>
      ),
      exits: [JOURNAL, LOGIN]
    });
    await sowBasil(page.user);
    await holdSave(batchPlacePlantInstances);

    act(() => notifySessionPurged());

    expect(await screen.findByText('ACCESO')).toBeInTheDocument();
  });
});
