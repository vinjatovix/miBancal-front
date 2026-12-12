import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useBedDuplication } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useBedDuplication';
import {
  createBed,
  getBedForEdit,
  getBedList
} from '../../../../../src/services/beds.service';
import {
  getLocationLayout,
  updateBedsLayout
} from '../../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import type { LocationLayoutResponse } from '../../../../../src/types/Location/LocationLayout';
import { buildBed } from '../../../../fixtures/beds/buildBed';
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
  createBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn()
}));

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  updateBedsLayout: vi.fn()
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn()
}));

const mockedCreateBed = vi.mocked(createBed);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedGetBedList = vi.mocked(getBedList);
const mockedGetLayout = vi.mocked(getLocationLayout);
const mockedUpdateLayout = vi.mocked(updateBedsLayout);
const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);

const LOCATION_ID = '11111111-1111-4111-8111-111111111111';
const SOURCE_ID = '22222222-2222-4222-8222-222222222221';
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
      buildLayoutCrop({ id: 'c2', plantId: 'p2', position: { x: 50, y: 50 } }),
      buildLayoutCrop({ id: 'c3', growthStatus: 'dead' })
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
  return { ...hook, onFitToView };
}

async function openForm(hook: ReturnType<typeof renderDuplication>) {
  act(() => hook.result.current.open(SOURCE_ID));
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetBedForEdit.mockResolvedValue({
    bed: buildBed({ id: SOURCE_ID, depth: 35, environment: 'greenhouse' }),
    etag: '"1"'
  });
  mockedGetBedList.mockResolvedValue([
    buildBed({ name: 'Maceta' }),
    buildBed({ name: 'Otro bancal' })
  ]);
  mockedCreateBed.mockImplementation(async (input) => ({
    bed: buildBed({ id: input.id, name: input.name }),
    etag: '"1"'
  }));
  mockedGetLayout.mockResolvedValue({ layout: buildLayout(), etag: ETAG });
  mockedUpdateLayout.mockResolvedValue({ etag: '"2"' });
  mockedBatchPlace.mockResolvedValue({ data: [] });
});

describe('useBedDuplication', () => {
  it('loads the source and the taken names when opened', async () => {
    const hook = renderDuplication();

    await openForm(hook);

    expect(hook.result.current.phase).toBe('form');
    expect(hook.result.current.bedName).toBe('Maceta');
    expect(hook.result.current.hasLiveCrops).toBe(true);
    expect(mockedGetBedForEdit).toHaveBeenCalledWith(SOURCE_ID);
    expect(mockedGetBedList).toHaveBeenCalledTimes(1);
  });

  it('does not open while the action is blocked', () => {
    const hook = renderDuplication({ blockedReason: 'blocked' });

    act(() => hook.result.current.open(SOURCE_ID));

    expect(hook.result.current.phase).toBe('idle');
    expect(mockedGetBedForEdit).not.toHaveBeenCalled();
  });

  it('closes with an error toast when the source cannot be loaded', async () => {
    mockedGetBedForEdit.mockRejectedValueOnce(new Error('boom'));
    const hook = renderDuplication();

    act(() => hook.result.current.open(SOURCE_ID));

    await waitFor(() => expect(toastMocks.showErrorToast).toHaveBeenCalled());
    expect(hook.result.current.phase).toBe('idle');
  });

  it('creates the copies in series, places them once and closes with a toast', async () => {
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 3, copyCrops: false })
    );

    expect(mockedCreateBed).toHaveBeenCalledTimes(3);
    const bodies = mockedCreateBed.mock.calls.map(([body]) => body);
    expect(bodies.map((body) => body.name)).toEqual([
      'Maceta 2',
      'Maceta 3',
      'Maceta 4'
    ]);
    expect(bodies[0]).toEqual({
      id: expect.any(String),
      name: 'Maceta 2',
      width: 100,
      height: 100,
      depth: 35,
      locationId: LOCATION_ID,
      shape: { kind: 'rectangle' },
      environment: 'greenhouse'
    });
    expect('bedType' in bodies[0]).toBe(false);
    expect(mockedGetLayout).toHaveBeenCalledWith(LOCATION_ID);
    expect(mockedUpdateLayout).toHaveBeenCalledTimes(1);
    const [locationId, placements, etag] = mockedUpdateLayout.mock.calls[0];
    expect(locationId).toBe(LOCATION_ID);
    expect(etag).toBe(ETAG);
    expect(placements.map((placement) => placement.id)).toEqual(
      bodies.map((body) => body.id)
    );
    expect(mockedBatchPlace).not.toHaveBeenCalled();
    expect(toastMocks.showSuccessToast).toHaveBeenCalledTimes(1);
    expect(hook.result.current.phase).toBe('idle');
  });

  it('omits environment and bed type when the source has none', async () => {
    mockedGetBedForEdit.mockResolvedValue({
      bed: buildBed({ id: SOURCE_ID, depth: 35, environment: null }),
      etag: '"1"'
    });
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 1, copyCrops: false })
    );

    const [body] = mockedCreateBed.mock.calls[0];
    expect('environment' in body).toBe(false);
    expect('bedType' in body).toBe(false);
  });

  it('reports the progress as current of total while creating', async () => {
    let release: () => void = () => undefined;
    mockedCreateBed.mockImplementationOnce(
      (input) =>
        new Promise((resolve) => {
          release = () =>
            resolve({ bed: buildBed({ id: input.id }), etag: '"1"' });
        })
    );
    const hook = renderDuplication();
    await openForm(hook);

    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = hook.result.current.confirm({ copies: 2, copyCrops: false });
    });

    await waitFor(() => expect(hook.result.current.phase).toBe('running'));
    expect(hook.result.current.progress).toEqual({ current: 1, total: 2 });
    await act(async () => {
      release();
      await pending;
    });
    expect(hook.result.current.phase).toBe('idle');
  });

  it('retries with the next free name when the server reports a conflict', async () => {
    mockedCreateBed.mockRejectedValueOnce(new ApiError('conflict', 409));
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 1, copyCrops: false })
    );

    const names = mockedCreateBed.mock.calls.map(([body]) => body.name);
    expect(names).toEqual(['Maceta 2', 'Maceta 3']);
    expect(hook.result.current.phase).toBe('idle');
  });

  it('sows the living crops once per placed copy when crops are requested', async () => {
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 2, copyCrops: true })
    );

    expect(mockedBatchPlace).toHaveBeenCalledTimes(2);
    const createdIds = mockedCreateBed.mock.calls.map(([body]) => body.id);
    expect(mockedBatchPlace.mock.calls.map(([call]) => call.bedId)).toEqual(
      createdIds
    );
    const [{ items }] = mockedBatchPlace.mock.calls[0];
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.plantId)).toEqual(['p1', 'p2']);
    expect(items.map((item) => item.position)).toEqual([
      { x: 10, y: 10 },
      { x: 50, y: 50 }
    ]);
    expect(items.every((item) => item.growthStatus === 'planted')).toBe(true);
  });

  it('places the created copies even when a later creation fails', async () => {
    let calls = 0;
    mockedCreateBed.mockImplementation(async (input) => {
      calls += 1;
      if (calls === 7) throw new ApiError('server', 500);
      return { bed: buildBed({ id: input.id, name: input.name }), etag: '"1"' };
    });
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 10, copyCrops: false })
    );

    expect(mockedCreateBed).toHaveBeenCalledTimes(7);
    expect(mockedUpdateLayout.mock.calls[0][1]).toHaveLength(6);
    expect(hook.result.current.phase).toBe('summary');
    expect(hook.result.current.result?.failedAt).toBe(6);
    expect(hook.result.current.result?.created).toHaveLength(6);
    expect(toastMocks.showSuccessToast).not.toHaveBeenCalled();
  });

  it('flags a concurrency error without retrying or sowing crops', async () => {
    mockedUpdateLayout.mockRejectedValueOnce(new PreconditionFailedError());
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 2, copyCrops: true })
    );

    expect(mockedUpdateLayout).toHaveBeenCalledTimes(1);
    expect(mockedBatchPlace).not.toHaveBeenCalled();
    const outcome = hook.result.current.result;
    expect(hook.result.current.phase).toBe('summary');
    expect(outcome?.layoutError).toBe('concurrency');
    expect(outcome?.created.every((copy) => !copy.placed)).toBe(true);
    expect(outcome?.created.every((copy) => copy.cropsCopied === false)).toBe(
      true
    );
  });

  it('flags any other placement error and cancels the crops', async () => {
    mockedUpdateLayout.mockRejectedValueOnce(new ApiError('bad', 400));
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 1, copyCrops: true })
    );

    expect(hook.result.current.result?.layoutError).toBe('other');
    expect(mockedBatchPlace).not.toHaveBeenCalled();
  });

  it('keeps a copy placed but empty when its crops are rejected', async () => {
    mockedBatchPlace.mockRejectedValueOnce(new ApiError('conflict', 409));
    const hook = renderDuplication();
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 2, copyCrops: true })
    );

    const outcome = hook.result.current.result;
    expect(hook.result.current.phase).toBe('summary');
    expect(outcome?.created.map((copy) => copy.placed)).toEqual([true, true]);
    expect(outcome?.created.map((copy) => copy.cropsCopied)).toEqual([
      false,
      true
    ]);
  });

  it('fits the view once the reloaded plan contains copies outside the frame', async () => {
    const layout = buildLayout({
      location: buildLocationLayoutSummary({ width: 300, height: 300 }),
      placedBeds: [sourceBed({ position: { x: 10, y: 10 }, crops: [] })]
    });
    const hook = renderDuplication({ layout });
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 5, copyCrops: false })
    );

    expect(hook.onFitToView).not.toHaveBeenCalled();
    const createdIds = mockedCreateBed.mock.calls.map(([body]) => body.id);
    hook.rerender({
      layout: buildLayout({
        location: layout.location,
        placedBeds: [
          ...layout.placedBeds,
          ...createdIds.map((id) => sourceBed({ id, crops: [] }))
        ]
      })
    });

    await waitFor(() => expect(hook.onFitToView).toHaveBeenCalledTimes(1));
    expect(toastMocks.showSuccessToast).toHaveBeenCalledWith(
      expect.stringContaining('fuera del marco')
    );
  });

  it('does not fit the view when every copy lands inside the frame and the view', async () => {
    const hook = renderDuplication({ viewBox: '-100 -100 1700 1200' });
    await openForm(hook);

    await act(() =>
      hook.result.current.confirm({ copies: 2, copyCrops: false })
    );

    expect(hook.onFitToView).not.toHaveBeenCalled();
  });

  it('closes from the summary back to idle', async () => {
    mockedUpdateLayout.mockRejectedValueOnce(new ApiError('bad', 400));
    const hook = renderDuplication();
    await openForm(hook);
    await act(() =>
      hook.result.current.confirm({ copies: 1, copyCrops: false })
    );

    act(() => hook.result.current.close());

    expect(hook.result.current.phase).toBe('idle');
    expect(hook.result.current.result).toBeNull();
  });
});
