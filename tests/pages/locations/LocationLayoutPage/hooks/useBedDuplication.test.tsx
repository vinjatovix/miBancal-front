import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../../src/i18n/core/t';
import { useBedDuplication } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useBedDuplication';
import {
  copyBed,
  createBed,
  getBedForEdit,
  getBedList
} from '../../../../../src/services/beds.service';
import {
  getLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../../src/services/locations.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import type { LocationLayoutResponse } from '../../../../../src/types/Location/LocationLayout';
import {
  BED_COPY_CONFLICT_ERRORS,
  buildCopiedBeds,
  DUPLICATION_LOCATION_ID,
  DUPLICATION_SOURCE_ID
} from '../../../../fixtures/beds/bedDuplication';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildLocationLayoutSummary,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

const toastMocks = vi.hoisted(() => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn()
}));

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'user-1' } }))
}));

vi.mock('../../../../../src/shared/toast/useToast', () => ({
  useToastActions: () => toastMocks
}));

vi.mock('../../../../../src/services/beds.service', () => ({
  copyBed: vi.fn(),
  createBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn()
}));

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn()
}));

const mockedCopyBed = vi.mocked(copyBed);
const mockedCreateBed = vi.mocked(createBed);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedGetBedList = vi.mocked(getBedList);
const mockedGetLayout = vi.mocked(getLocationLayout);

const LOCATION_ID = DUPLICATION_LOCATION_ID;
const SOURCE_ID = DUPLICATION_SOURCE_ID;
const ETAG = '"fresh"';

function sourceBed(overrides = {}) {
  return buildPlacedBed({
    id: SOURCE_ID,
    name: 'Maceta',
    width: 100,
    height: 100,
    position: { x: 600, y: 400 },
    rotation: 0,
    crops: [
      buildLayoutCrop({ id: 'c1', plantId: 'p1', position: { x: 10, y: 10 } }),
      buildLayoutCrop({ id: 'c2', growthStatus: 'dead' })
    ],
    ...overrides
  });
}

function buildLayout(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return buildLocationLayout({
    placedBeds: [sourceBed()],
    unplacedBeds: [],
    ...overrides
  });
}

interface RenderOptions {
  readonly layout?: LocationLayoutResponse;
  readonly blockedReason?: string;
  readonly viewBox?: string;
}

function renderDuplication(options: RenderOptions = {}) {
  const onFitToView = vi.fn();
  const queryClient = createTestQueryClient();
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
  const hook = renderHook(
    ({ layout }: { layout: LocationLayoutResponse }) =>
      useBedDuplication({
        locationId: LOCATION_ID,
        layout,
        blockedReason: options.blockedReason,
        onFitToView,
        viewBox: options.viewBox
      }),
    {
      initialProps: { layout: options.layout ?? buildLayout() },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
  return { ...hook, onFitToView, queryClient, invalidateSpy };
}

type DuplicationHook = ReturnType<typeof renderDuplication>;

function openForm(hook: DuplicationHook) {
  act(() => hook.result.current.open(SOURCE_ID));
}

async function confirmCopies(
  hook: DuplicationHook,
  copies = 3,
  copyCrops = false
) {
  await act(() => hook.result.current.confirm({ copies, copyCrops }));
}

function sentCopyIds(): readonly string[] {
  return mockedCopyBed.mock.calls.flatMap(([, request]) =>
    request.copies.map((copy) => copy.id)
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedCopyBed.mockImplementation(async (_bedId, request) => ({
    beds: buildCopiedBeds(request.copies.map((copy) => copy.id)),
    etag: ETAG
  }));
  mockedGetLayout.mockResolvedValue({ layout: buildLayout(), etag: ETAG });
});

describe('useBedDuplication', () => {
  describe('opening', () => {
    it('opens the form from the layout without any request', () => {
      const hook = renderDuplication();

      openForm(hook);

      expect(hook.result.current.phase).toBe('form');
      expect(hook.result.current.bedName).toBe('Maceta');
      expect(hook.result.current.hasLiveCrops).toBe(true);
      expect(hook.result.current.errorMessage).toBeNull();
      expect(mockedGetBedForEdit).not.toHaveBeenCalled();
      expect(mockedGetBedList).not.toHaveBeenCalled();
      expect(mockedGetLayout).not.toHaveBeenCalled();
    });

    it('offers no crops when every crop of the bed is over', () => {
      const hook = renderDuplication({
        layout: buildLayout({
          placedBeds: [
            sourceBed({ crops: [buildLayoutCrop({ growthStatus: 'dead' })] })
          ]
        })
      });

      openForm(hook);

      expect(hook.result.current.hasLiveCrops).toBe(false);
    });

    it('does not open while the action is blocked', () => {
      const hook = renderDuplication({ blockedReason: 'blocked' });

      openForm(hook);

      expect(hook.result.current.phase).toBe('idle');
    });

    it('does not open for a bed that is not placed', () => {
      const hook = renderDuplication();

      act(() => hook.result.current.open('missing-bed'));

      expect(hook.result.current.phase).toBe('idle');
    });
  });

  describe('success', () => {
    it('creates every copy in one call, reloads the plan and closes with a toast', async () => {
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook, 3, false);

      expect(mockedCopyBed).toHaveBeenCalledTimes(1);
      const [bedId, request] = mockedCopyBed.mock.calls[0]!;
      expect(bedId).toBe(SOURCE_ID);
      expect(request.includeCrops).toBe(false);
      expect(request.copies).toHaveLength(3);
      expect(mockedCreateBed).not.toHaveBeenCalled();
      expect(mockedGetLayout).toHaveBeenCalledWith(LOCATION_ID);
      expect(hook.invalidateSpy).toHaveBeenCalledWith({
        queryKey: bedKeys.all('user-1')
      });
      expect(toastMocks.showSuccessToast).toHaveBeenCalledWith(
        'Se han creado 3 copias de «Maceta».'
      );
      expect(toastMocks.showErrorToast).not.toHaveBeenCalled();
      expect(hook.result.current.phase).toBe('idle');
    });

    it('marks the log as out of date', async () => {
      const hook = renderDuplication();
      const logKey = cultivationLogKeys.list('user-1', {});
      hook.queryClient.setQueryData(logKey, []);
      openForm(hook);

      await confirmCopies(hook, 1, true);

      expect(hook.queryClient.getQueryState(logKey)?.isInvalidated).toBe(true);
    });

    it('asks for the crops and says so in the toast', async () => {
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook, 1, true);

      expect(mockedCopyBed.mock.calls[0]![1].includeCrops).toBe(true);
      expect(toastMocks.showSuccessToast).toHaveBeenCalledWith(
        'Se ha creado 1 copia de «Maceta» con sus cultivos.'
      );
    });

    it('stays running until the reloaded plan arrives', async () => {
      const reload: { deliver?: (value: LocationLayoutWithMeta) => void } = {};
      mockedGetLayout.mockReturnValueOnce(
        new Promise((resolve) => {
          reload.deliver = resolve;
        })
      );
      const hook = renderDuplication();
      openForm(hook);

      let pending: Promise<void> = Promise.resolve();
      act(() => {
        pending = hook.result.current.confirm({ copies: 1, copyCrops: false });
      });

      await waitFor(() => expect(mockedGetLayout).toHaveBeenCalledTimes(1));
      expect(hook.result.current.phase).toBe('running');
      expect(toastMocks.showSuccessToast).not.toHaveBeenCalled();
      await act(async () => {
        reload.deliver?.({ layout: buildLayout(), etag: ETAG });
        await pending;
      });
      expect(hook.result.current.phase).toBe('idle');
    });

    it('loads the plan again instead of reusing a load started before the copy', async () => {
      const freshLayout = { layout: buildLayout(), etag: '"after-copy"' };
      mockedGetLayout
        .mockReturnValueOnce(new Promise(() => undefined))
        .mockResolvedValueOnce(freshLayout);
      const hook = renderDuplication();
      hook.queryClient.setDefaultOptions({ queries: { gcTime: 60_000 } });
      void hook.queryClient
        .query({
          queryKey: locationKeys.layout(LOCATION_ID),
          queryFn: () => getLocationLayout(LOCATION_ID)
        })
        .catch(() => undefined);
      openForm(hook);

      await confirmCopies(hook, 1);

      expect(mockedGetLayout).toHaveBeenCalledTimes(2);
      expect(
        hook.queryClient.getQueryData(locationKeys.layout(LOCATION_ID))
      ).toEqual(freshLayout);
      expect(hook.result.current.phase).toBe('idle');
    });

    it('reports the copies as created even when the plan cannot be reloaded', async () => {
      mockedGetLayout.mockRejectedValueOnce(new ApiError('server', 500));
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook, 2);

      expect(toastMocks.showSuccessToast).toHaveBeenCalledWith(
        'Se han creado 2 copias de «Maceta».'
      );
      expect(hook.result.current.errorMessage).toBeNull();
      expect(hook.result.current.phase).toBe('idle');
      expect(mockedCopyBed).toHaveBeenCalledTimes(1);
    });
  });

  describe('retryable failure', () => {
    it('keeps the form open with an error and leaves the plan alone', async () => {
      mockedCopyBed.mockRejectedValueOnce(new ApiError('server', 500));
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook);

      expect(hook.result.current.phase).toBe('form');
      expect(hook.result.current.errorMessage).toBe(
        t('bed.duplicate.retry_error')
      );
      expect(mockedGetLayout).not.toHaveBeenCalled();
      expect(toastMocks.showErrorToast).not.toHaveBeenCalled();
      expect(mockedCopyBed).toHaveBeenCalledTimes(1);
    });

    it('clears the error and calls the server again on a new confirm', async () => {
      const retry: { release?: () => void } = {};
      mockedCopyBed
        .mockRejectedValueOnce(new ApiError('server', 500))
        .mockImplementationOnce(
          (_bedId, request) =>
            new Promise((resolve) => {
              retry.release = () =>
                resolve({
                  beds: buildCopiedBeds(request.copies.map((copy) => copy.id)),
                  etag: ETAG
                });
            })
        );
      const hook = renderDuplication();
      openForm(hook);
      await confirmCopies(hook);

      let pending: Promise<void> = Promise.resolve();
      act(() => {
        pending = hook.result.current.confirm({ copies: 3, copyCrops: false });
      });

      await waitFor(() => expect(mockedCopyBed).toHaveBeenCalledTimes(2));
      expect(hook.result.current.phase).toBe('running');
      expect(hook.result.current.errorMessage).toBeNull();
      await act(async () => {
        retry.release?.();
        await pending;
      });
      expect(hook.result.current.phase).toBe('idle');
    });

    it('clears the error when the dialog closes', async () => {
      mockedCopyBed.mockRejectedValueOnce(new ApiError('bad', 400));
      const hook = renderDuplication();
      openForm(hook);
      await confirmCopies(hook);

      act(() => hook.result.current.close());

      expect(hook.result.current.phase).toBe('idle');
      expect(hook.result.current.errorMessage).toBeNull();
    });
  });

  describe('unconfirmed result', () => {
    it.each([
      ['a network failure', new NetworkError(new TypeError('offline'))],
      [
        'a copy id already in use',
        new ApiError('conflict', 409, BED_COPY_CONFLICT_ERRORS.copyIdInUse)
      ]
    ])('reloads the plan and warns after %s', async (_case, error) => {
      mockedCopyBed.mockRejectedValueOnce(error);
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook);

      expect(mockedGetLayout).toHaveBeenCalledWith(LOCATION_ID);
      expect(hook.invalidateSpy).toHaveBeenCalledWith({
        queryKey: cultivationLogKeys.lists('user-1')
      });
      expect(toastMocks.showErrorToast).toHaveBeenCalledWith(
        t('bed.duplicate.unconfirmed')
      );
      expect(toastMocks.showSuccessToast).not.toHaveBeenCalled();
      expect(hook.result.current.phase).toBe('idle');
      expect(mockedCopyBed).toHaveBeenCalledTimes(1);
    });
  });

  describe('plan changed or bed missing', () => {
    it.each([
      ['bedOverlap', BED_COPY_CONFLICT_ERRORS.bedOverlap],
      [
        'concurrentModification',
        BED_COPY_CONFLICT_ERRORS.concurrentModification
      ]
    ])(
      'reloads the plan and warns after a %s conflict',
      async (_case, errors) => {
        mockedCopyBed.mockRejectedValueOnce(
          new ApiError('conflict', 409, errors)
        );
        const hook = renderDuplication();
        openForm(hook);

        await confirmCopies(hook);

        expect(mockedGetLayout).toHaveBeenCalledWith(LOCATION_ID);
        expect(toastMocks.showErrorToast).toHaveBeenCalledWith(
          t('bed.duplicate.layout_changed')
        );
        expect(hook.result.current.phase).toBe('idle');
        expect(mockedCopyBed).toHaveBeenCalledTimes(1);
      }
    );

    it('reloads the plan and warns when the bed no longer exists', async () => {
      mockedCopyBed.mockRejectedValueOnce(new ApiError('not found', 404));
      const hook = renderDuplication();
      openForm(hook);

      await confirmCopies(hook);

      expect(mockedGetLayout).toHaveBeenCalledWith(LOCATION_ID);
      expect(toastMocks.showErrorToast).toHaveBeenCalledWith(
        t('bed.duplicate.source_missing')
      );
      expect(hook.result.current.phase).toBe('idle');
    });

    it.each([
      [
        'a network failure',
        new NetworkError(new TypeError('offline')),
        'bed.duplicate.unconfirmed'
      ],
      [
        'a bedOverlap conflict',
        new ApiError('conflict', 409, BED_COPY_CONFLICT_ERRORS.bedOverlap),
        'bed.duplicate.layout_changed'
      ],
      [
        'a missing bed',
        new ApiError('not found', 404),
        'bed.duplicate.source_missing'
      ]
    ] as const)(
      'stays running until the plan is reloaded after %s',
      async (_case, error, messageKey) => {
        const reload: { deliver?: (value: LocationLayoutWithMeta) => void } =
          {};
        mockedCopyBed.mockRejectedValueOnce(error);
        mockedGetLayout.mockReturnValueOnce(
          new Promise((resolve) => {
            reload.deliver = resolve;
          })
        );
        const hook = renderDuplication();
        openForm(hook);

        let pending: Promise<void> = Promise.resolve();
        act(() => {
          pending = hook.result.current.confirm({
            copies: 1,
            copyCrops: false
          });
        });

        await waitFor(() => expect(mockedGetLayout).toHaveBeenCalledTimes(1));
        expect(hook.result.current.phase).toBe('running');
        expect(toastMocks.showErrorToast).not.toHaveBeenCalled();
        await act(async () => {
          reload.deliver?.({ layout: buildLayout(), etag: ETAG });
          await pending;
        });
        expect(toastMocks.showErrorToast).toHaveBeenCalledWith(t(messageKey));
        expect(hook.invalidateSpy).toHaveBeenCalledWith({
          queryKey: bedKeys.all('user-1')
        });
        expect(hook.result.current.phase).toBe('idle');
      }
    );
  });

  describe('fit to view', () => {
    it('fits the view once the reloaded plan contains copies outside the frame', async () => {
      const layout = buildLayout({
        location: buildLocationLayoutSummary({ width: 300, height: 300 }),
        placedBeds: [sourceBed({ position: { x: 10, y: 10 }, crops: [] })]
      });
      const hook = renderDuplication({ layout });
      openForm(hook);

      await confirmCopies(hook, 5);

      expect(hook.onFitToView).not.toHaveBeenCalled();
      expect(toastMocks.showSuccessToast).toHaveBeenCalledWith(
        expect.stringContaining('fuera del marco')
      );
      const copyIds = sentCopyIds();
      const reloadedLayout = () =>
        buildLayout({
          location: layout.location,
          placedBeds: [
            ...layout.placedBeds,
            ...copyIds.map((id) => sourceBed({ id, crops: [] }))
          ]
        });
      hook.rerender({ layout: reloadedLayout() });

      await waitFor(() => expect(hook.onFitToView).toHaveBeenCalledTimes(1));
      expect(hook.onFitToView).toHaveBeenCalledWith([SOURCE_ID, ...copyIds]);

      hook.rerender({ layout: reloadedLayout() });
      expect(hook.onFitToView).toHaveBeenCalledTimes(1);
    });

    it('waits until the reloaded plan contains every copy before fitting', async () => {
      const layout = buildLayout({
        location: buildLocationLayoutSummary({ width: 300, height: 300 }),
        placedBeds: [sourceBed({ position: { x: 10, y: 10 }, crops: [] })]
      });
      const hook = renderDuplication({ layout });
      openForm(hook);
      await confirmCopies(hook, 5);
      const [firstId, ...otherIds] = sentCopyIds();

      hook.rerender({
        layout: buildLayout({
          location: layout.location,
          placedBeds: [...layout.placedBeds, sourceBed({ id: firstId })]
        })
      });
      expect(hook.onFitToView).not.toHaveBeenCalled();

      hook.rerender({
        layout: buildLayout({
          location: layout.location,
          placedBeds: [
            ...layout.placedBeds,
            ...[firstId!, ...otherIds].map((id) => sourceBed({ id }))
          ]
        })
      });
      await waitFor(() => expect(hook.onFitToView).toHaveBeenCalledTimes(1));
    });

    it('does not fit the view when every copy lands inside the frame and the view', async () => {
      const hook = renderDuplication({ viewBox: '-100 -100 1700 1200' });
      openForm(hook);

      await confirmCopies(hook, 2);
      hook.rerender({
        layout: buildLayout({
          placedBeds: [
            sourceBed(),
            ...sentCopyIds().map((id) => sourceBed({ id }))
          ]
        })
      });

      expect(hook.onFitToView).not.toHaveBeenCalled();
    });
  });
});
