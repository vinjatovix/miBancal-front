import {
  onlineManager,
  QueryClientProvider,
  useQuery,
  type QueryClient
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createContext, useContext, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { queryClient as appQueryClient } from '../../../../../src/app/queryClient';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { LAYOUT_RELOAD_LIMIT_MS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutReload';
import { useLayoutEditor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import { useLayoutPlacementSave } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlacementSave';
import type { LayoutSaveRequest } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSaveMutation';
import {
  getLocationLayout,
  updateLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import type { BedPosition } from '../../../../../src/types/Location/LocationLayout';
import { buildPositionState } from '../../../../fixtures/layoutInteractionFixtures';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { createDeferred } from '../../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  updateLocationLayout: vi.fn()
}));

const mockedUpdate = vi.mocked(updateLocationLayout);
const mockedGetLayout = vi.mocked(getLocationLayout);

const LOCATION_ID = 'loc-1';
const LAYOUT_KEY = locationKeys.layout(LOCATION_ID);
const BED_ID = '22222222-2222-4222-8222-222222222221';
const NEIGHBOR_ID = '22222222-2222-4222-8222-222222222222';
const THIRD_ID = '22222222-2222-4222-8222-222222222223';
const OLD_POSITION: BedPosition = { x: 100, y: 100 };
const NEW_POSITION: BedPosition = { x: 500, y: 100 };
const NEVER = new Promise<never>(() => undefined);

function planWith(position: BedPosition, etag: string): LocationLayoutWithMeta {
  return {
    layout: buildLocationLayout({
      placedBeds: [
        buildPlacedBed({ id: BED_ID, position, rotation: 0 }),
        buildPlacedBed({
          id: NEIGHBOR_ID,
          position: { x: 1000, y: 100 },
          rotation: 0
        })
      ],
      unplacedBeds: []
    }),
    etag
  };
}

const OLD_PLAN = planWith(OLD_POSITION, '"1"');
const SAVED_PLAN = planWith(NEW_POSITION, '"2"');

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

const PlanContext = createContext(OLD_PLAN);
const CHANGED_ELSEWHERE =
  'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.';
const NOTHING_LEFT_TO_SAVE = 'La disposición cambió en otro sitio.';
const SAVED = 'Disposición guardada.';

function PlanReader({ children }: { readonly children: ReactNode }) {
  const { data = OLD_PLAN } = useQuery({
    queryKey: LAYOUT_KEY,
    queryFn: () => getLocationLayout(LOCATION_ID),
    staleTime: Infinity
  });
  return <PlanContext value={data}>{children}</PlanContext>;
}

function renderPlan(plan: LocationLayoutWithMeta = OLD_PLAN) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(LAYOUT_KEY, plan);
  queryClient.setQueryData(bedKeys.list(''), []);
  const positions: (BedPosition | undefined)[] = [];
  const Providers = wrapperFor(queryClient);
  const view = renderHook(
    () => {
      const data = useContext(PlanContext);
      useQuery({
        queryKey: bedKeys.list(''),
        queryFn: () => NEVER,
        staleTime: Infinity
      });
      const interaction = useLayoutInteraction(buildPositionState());
      const editor = useLayoutEditor(
        LOCATION_ID,
        data.etag,
        data.layout,
        interaction
      );
      positions.push(
        editor.placedBeds.find(({ id }) => id === BED_ID)?.position
      );
      return { editor, interaction };
    },
    {
      wrapper: ({ children }) => (
        <Providers>
          <PlanReader>{children}</PlanReader>
        </Providers>
      )
    }
  );
  const phase = () => view.result.current.interaction.getState().saving;
  return { ...view, queryClient, positions, phase };
}

function moveBed(
  { result }: ReturnType<typeof renderPlan>,
  position: BedPosition = NEW_POSITION
): void {
  act(() =>
    result.current.editor.placeMany([
      { id: BED_ID, placement: { position, rotation: 0 } }
    ])
  );
}

function retainResponse() {
  const response = createDeferred<LocationLayoutWithMeta>();
  mockedUpdate.mockReturnValueOnce(response.promise);
  return response;
}

beforeEach(() => {
  vi.resetAllMocks();
  toastStore.clearToasts();
});

afterEach(() => {
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

describe('useLayoutPlacementSave in the editor', () => {
  it('locks the plan until the saved positions reach it', async () => {
    const response = retainResponse();
    const view = renderPlan();
    moveBed(view);
    const firstRender = view.positions.length - 1;
    const toastPhases: string[] = [];
    const unsubscribe = toastStore.subscribe(() => {
      if (toastStore.getSnapshot().length > 0) toastPhases.push(view.phase());
    });

    act(() => view.result.current.editor.save());
    expect(view.phase()).toBe(SAVE_PHASES.saving);

    await act(async () => response.resolve(SAVED_PLAN));
    await waitFor(() => expect(toastPhases).toEqual([SAVE_PHASES.idle]));
    unsubscribe();

    expect(view.result.current.editor.dirty).toBe(false);
    expect(view.result.current.editor.canUndo).toBe(false);
    for (const position of view.positions.slice(firstRender))
      expect(position).toEqual(NEW_POSITION);
  });

  it('frees the plan and keeps the move when the save fails', async () => {
    const response = retainResponse();
    const view = renderPlan();
    moveBed(view);
    act(() => view.result.current.editor.save());

    await act(async () => response.reject(new ApiError('Server error', 500)));

    await waitFor(() => expect(view.phase()).toBe(SAVE_PHASES.idle));
    expect(view.result.current.editor.dirty).toBe(true);
  });

  it('frees the plan and keeps the move when there is no network', async () => {
    mockedUpdate.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    onlineManager.setOnline(false);
    const view = renderPlan();
    view.queryClient.setDefaultOptions({
      mutations: appQueryClient.getDefaultOptions().mutations
    });
    view.rerender();
    moveBed(view);

    await act(async () => view.result.current.editor.save());

    await waitFor(() => expect(view.phase()).toBe(SAVE_PHASES.idle));
    expect(view.result.current.editor.dirty).toBe(true);
  });

  it('frees the plan after a change made by someone else', async () => {
    mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
    mockedGetLayout.mockResolvedValue(OLD_PLAN);
    const view = renderPlan();
    moveBed(view);

    await act(async () => view.result.current.editor.save());

    await waitFor(() => expect(toastStore.getSnapshot()).toHaveLength(1));
    expect(view.phase()).toBe(SAVE_PHASES.idle);
  });

  describe('with three moved beds', () => {
    const MOVED_IDS = [BED_ID, NEIGHBOR_ID, THIRD_ID] as const;
    const oldPlace = (index: number) => ({ x: 100 + index * 500, y: 100 });
    const newPlace = (index: number) => ({ x: 100 + index * 500, y: 900 });

    function threeBeds(
      placeOf: (index: number) => BedPosition,
      etag: string,
      ids: readonly string[] = MOVED_IDS
    ): LocationLayoutWithMeta {
      return {
        layout: buildLocationLayout({
          placedBeds: ids.map((id, index) =>
            buildPlacedBed({ id, position: placeOf(index), rotation: 0 })
          ),
          unplacedBeds: []
        }),
        etag
      };
    }

    function openAndMove() {
      const view = renderPlan(threeBeds(oldPlace, '"1"'));
      act(() => {
        const { editor } = view.result.current;
        editor.placeMany(
          MOVED_IDS.map((id, index) => ({
            id,
            placement: { position: newPlace(index), rotation: 0 }
          }))
        );
      });
      act(() => view.result.current.editor.beginBedDrag(BED_ID));
      act(() => view.result.current.editor.moveBedDrag(0, 300));
      act(() => view.result.current.editor.endBedDrag());
      return view;
    }

    const messages = () =>
      toastStore.getSnapshot().map(({ message }) => message);

    const placesOf = ({ result }: ReturnType<typeof renderPlan>) =>
      result.current.editor.placedBeds.map(({ position }) => position);

    const save = ({ result }: ReturnType<typeof renderPlan>) =>
      act(async () => result.current.editor.save());

    it('keeps the moves after a change made elsewhere and saves them later', async () => {
      mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
      mockedGetLayout.mockResolvedValue(threeBeds(oldPlace, '"5"'));
      const view = openAndMove();
      const moved = placesOf(view);

      await save(view);
      await waitFor(() => expect(messages()).toEqual([CHANGED_ELSEWHERE]));

      expect(view.phase()).toBe(SAVE_PHASES.idle);
      expect(placesOf(view)).toEqual(moved);
      expect(view.result.current.editor.canUndo).toBe(true);
      mockedUpdate.mockResolvedValueOnce(
        threeBeds((index) => moved[index] ?? oldPlace(index), '"6"')
      );
      await save(view);
      await waitFor(() => expect(view.result.current.editor.dirty).toBe(false));
      expect(mockedUpdate.mock.calls[1]?.[2]).toBe('"5"');
      expect(mockedUpdate.mock.calls[1]?.[1].beds).toHaveLength(3);
    });

    it('forgets the bed that no longer exists', async () => {
      mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
      mockedGetLayout.mockResolvedValue(
        threeBeds(oldPlace, '"5"', [BED_ID, NEIGHBOR_ID])
      );
      const view = openAndMove();
      await save(view);
      await waitFor(() => expect(messages()).toEqual([CHANGED_ELSEWHERE]));

      mockedUpdate.mockReturnValueOnce(NEVER);
      await save(view);

      expect(mockedUpdate.mock.calls[1]?.[1].beds?.map(({ id }) => id)).toEqual(
        [BED_ID, NEIGHBOR_ID]
      );
    });

    it.each([
      ['the other moves are saved', [BED_ID, NEIGHBOR_ID]],
      ['none of the moved beds remains', []]
    ])(
      'does not say saved when a moved bed was deleted elsewhere and %s',
      async (_case, remainingIds) => {
        mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
        const view = openAndMove();
        const moved = placesOf(view);
        mockedGetLayout.mockResolvedValue(
          threeBeds(
            (index) => moved[index] ?? oldPlace(index),
            '"5"',
            remainingIds
          )
        );

        await save(view);

        await waitFor(() => expect(messages()).toEqual([NOTHING_LEFT_TO_SAVE]));
        expect(view.phase()).toBe(SAVE_PHASES.idle);
        expect(view.result.current.editor.dirty).toBe(false);
        expect(view.result.current.editor.canUndo).toBe(false);
      }
    );

    it('says saved when the bed deleted elsewhere had not been moved', async () => {
      mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
      const view = renderPlan(threeBeds(oldPlace, '"1"'));
      moveBed(view, newPlace(0));
      mockedGetLayout.mockResolvedValue(
        threeBeds(
          (index) => (index === 0 ? newPlace(0) : oldPlace(index)),
          '"5"',
          [BED_ID, NEIGHBOR_ID]
        )
      );

      await save(view);

      await waitFor(() => expect(messages()).toEqual([SAVED]));
    });

    it('keeps the moves when the reload fails', async () => {
      mockedUpdate.mockRejectedValueOnce(new ApiError('Changed', 412));
      mockedGetLayout.mockRejectedValue(new TypeError('Failed to fetch'));
      const view = openAndMove();
      const moved = placesOf(view);

      await save(view);
      await waitFor(() =>
        expect(view.phase()).toBe(SAVE_PHASES.failedAwaitingReload)
      );

      expect(placesOf(view)).toEqual(moved);
      expect(view.result.current.editor.canUndo).toBe(true);
      expect(messages()).toEqual(['La disposición cambió en otro sitio.']);
    });

    it.each([
      ['the reload', new ApiError('Changed', 412)],
      ['an earlier read', new TypeError('Failed to fetch')]
    ])(
      'gives the save for done when %s brings the moves',
      async (_source, error) => {
        const answer = retainResponse();
        const view = openAndMove();
        const moved = placesOf(view);
        const saved = threeBeds(
          (index) => moved[index] ?? oldPlace(index),
          '"5"'
        );
        mockedGetLayout.mockResolvedValue(saved);
        await save(view);
        await act(() =>
          view.queryClient.refetchQueries({ queryKey: LAYOUT_KEY })
        );

        await act(async () => answer.reject(error));

        await waitFor(() =>
          expect(messages()).toEqual(['Disposición guardada.'])
        );
        expect(view.phase()).toBe(SAVE_PHASES.idle);
        expect(view.result.current.editor.dirty).toBe(false);
        expect(view.result.current.editor.canUndo).toBe(false);
      }
    );
  });

  it('frees the plan after the time limit when the network is lost after a change made elsewhere', async () => {
    vi.useFakeTimers();
    mockedGetLayout.mockResolvedValue(OLD_PLAN);
    const answer = retainResponse();
    const view = renderPlan();
    moveBed(view);
    await act(async () => view.result.current.editor.save());
    await vi.waitFor(() => expect(mockedUpdate).toHaveBeenCalledOnce());
    onlineManager.setOnline(false);

    await act(async () => {
      answer.reject(new ApiError('Changed', 412));
      await vi.advanceTimersByTimeAsync(LAYOUT_RELOAD_LIMIT_MS - 1);
    });
    expect(view.phase()).toBe(SAVE_PHASES.saving);
    await act(() => vi.advanceTimersByTimeAsync(10));

    expect(view.phase()).toBe(SAVE_PHASES.failedAwaitingReload);
    expect(view.result.current.editor.dirty).toBe(true);
  });

  it('does not lock the plan with a conflict found before sending', () => {
    const view = renderPlan();
    moveBed(view, { x: 1000, y: 100 });

    act(() => view.result.current.editor.save());

    expect(view.phase()).toBe(SAVE_PHASES.idle);
    expect(mockedUpdate).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()).toHaveLength(1);
  });

  it('sends one request when it is saved twice in the same turn', async () => {
    const response = retainResponse();
    const view = renderPlan();
    moveBed(view);

    act(() => {
      view.result.current.editor.save();
      view.result.current.editor.save();
    });
    await act(async () => response.resolve(SAVED_PLAN));
    await waitFor(() => expect(view.phase()).toBe(SAVE_PHASES.idle));

    expect(mockedUpdate).toHaveBeenCalledOnce();
  });

  it('keeps the saved plan when an older read answers later', async () => {
    const response = retainResponse();
    const olderRead = createDeferred<LocationLayoutWithMeta>();
    mockedGetLayout.mockReturnValueOnce(olderRead.promise);
    const view = renderPlan();
    moveBed(view);
    act(() => {
      void view.queryClient.refetchQueries({ queryKey: LAYOUT_KEY });
    });
    expect(mockedGetLayout).toHaveBeenCalledOnce();
    act(() => view.result.current.editor.save());

    await act(async () => response.resolve(SAVED_PLAN));
    await waitFor(() => expect(view.phase()).toBe(SAVE_PHASES.idle));
    await act(async () => olderRead.resolve(OLD_PLAN));

    expect(view.queryClient.getQueryData(LAYOUT_KEY)).toEqual(SAVED_PLAN);
    expect(view.positions.at(-1)).toEqual(NEW_POSITION);
  });
});

const REQUEST: LayoutSaveRequest = {
  body: { beds: [{ id: BED_ID, position: NEW_POSITION }] },
  snapshots: [{ id: BED_ID, position: NEW_POSITION, rotation: 0 }]
};

function renderSave() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryDefaults(LAYOUT_KEY, { gcTime: Infinity });
  queryClient.setQueryData(LAYOUT_KEY, OLD_PLAN);
  const onSaved = vi.fn();
  const view = renderHook(
    () => {
      const interaction = useLayoutInteraction(buildPositionState());
      const saver = useLayoutPlacementSave({
        interaction,
        locationId: LOCATION_ID,
        etag: OLD_PLAN.etag,
        layout: OLD_PLAN.layout,
        nameOf: (id) => id,
        hasPendingIn: () => true,
        onSaved
      });
      return { interaction, saver };
    },
    { wrapper: wrapperFor(queryClient) }
  );
  const phase = () => view.result.current.interaction.getState().saving;
  return { ...view, queryClient, onSaved, phase };
}

describe('useLayoutPlacementSave', () => {
  it('frees the plan when something throws after the response', async () => {
    mockedUpdate.mockResolvedValueOnce(SAVED_PLAN);
    const { result, queryClient, phase } = renderSave();
    vi.spyOn(queryClient, 'cancelQueries').mockRejectedValueOnce(
      new Error('Broken cache')
    );

    await act(async () => {
      await expect(result.current.saver.save(REQUEST, null)).rejects.toThrow();
    });

    expect(phase()).toBe(SAVE_PHASES.idle);
  });

  it('creates no plan data when the session was closed meanwhile', async () => {
    const response = retainResponse();
    const { result, queryClient, onSaved, phase } = renderSave();
    let saving: Promise<void> | undefined;
    act(() => {
      saving = result.current.saver.save(REQUEST, null);
    });
    await waitFor(() => expect(mockedUpdate).toHaveBeenCalledOnce());
    queryClient.clear();

    await act(async () => {
      response.resolve(SAVED_PLAN);
      await saving;
    });

    expect(queryClient.getQueryData(LAYOUT_KEY)).toBeUndefined();
    expect(onSaved).toHaveBeenCalledOnce();
    expect(phase()).toBe(SAVE_PHASES.idle);
  });
});
