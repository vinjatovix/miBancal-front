import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LAYOUT_RELOADS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutReload';
import {
  useLayoutSaveMutation,
  type LayoutSaveRequest
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSaveMutation';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  updateLocationLayout: vi.fn()
}));

const mockedUpdate = vi.mocked(updateLocationLayout);
const mockedGetLayout = vi.mocked(getLocationLayout);

const BED_ID = '22222222-2222-4222-8222-222222222221';
const OTHER_BED_ID = '22222222-2222-4222-8222-222222222222';
const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';
const OTHER_GREENHOUSE_ID = '66666666-6666-4666-8666-666666666662';

const before = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({
      id: BED_ID,
      name: 'Tomates',
      position: { x: 10, y: 10 },
      rotation: 90,
      environment: 'outdoor'
    }),
    buildPlacedBed({ id: OTHER_BED_ID, name: 'Lechugas' })
  ],
  unplacedBeds: [],
  greenhouses: [
    buildGreenhouseSummary({ id: GREENHOUSE_ID, name: 'Norte' }),
    buildGreenhouseSummary({ id: OTHER_GREENHOUSE_ID, name: 'Sur' })
  ]
});

const after = buildLocationLayout({
  ...before,
  placedBeds: [
    buildPlacedBed({
      id: BED_ID,
      name: 'Tomates',
      position: { x: 50, y: 10 },
      rotation: 90,
      environment: 'greenhouse'
    }),
    before.placedBeds[1] ?? buildPlacedBed()
  ]
});

const REQUEST: LayoutSaveRequest = {
  body: { beds: [{ id: BED_ID, position: { x: 50, y: 10 } }] },
  snapshots: [{ id: BED_ID, position: { x: 50, y: 10 }, rotation: 90 }]
};

const NAMES: Record<string, string> = {
  [BED_ID]: 'Tomates',
  [OTHER_BED_ID]: 'Lechugas',
  [GREENHOUSE_ID]: 'Norte',
  [OTHER_GREENHOUSE_ID]: 'Sur'
};

function nameOf(id: string): string {
  return NAMES[id] ?? id;
}

function renderSave() {
  const onReloaded = vi.fn();
  const queryClient = createTestQueryClient();
  queryClient.setQueryDefaults(locationKeys.layout('loc-1'), {
    gcTime: Infinity
  });
  queryClient.setQueryData(locationKeys.layout('loc-1'), {
    layout: before,
    etag: '"7"'
  });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const rendered = renderHook(
    () => {
      useQuery({
        queryKey: locationKeys.layout('loc-1'),
        queryFn: () => getLocationLayout('loc-1'),
        staleTime: Infinity
      });
      return useLayoutSaveMutation({
        locationId: 'loc-1',
        etag: '"7"',
        layout: before,
        nameOf,
        hasPendingIn: () => true,
        onReloaded
      });
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      )
    }
  );
  return { ...rendered, queryClient, invalidate, onReloaded };
}

function conflict(errors: Record<string, string>): ApiError {
  return new ApiError('Conflict', 409, errors);
}

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
});

describe('useLayoutSaveMutation', () => {
  it('writes the 200 layout and its ETag to the cache without reading it again', async () => {
    mockedUpdate.mockResolvedValueOnce({ layout: after, etag: '"8"' });
    const { result, queryClient } = renderSave();

    const outcome = await act(() => result.current.save(REQUEST));

    expect(outcome.kind).toBe('saved');
    expect(mockedUpdate).toHaveBeenCalledWith('loc-1', REQUEST.body, '"7"');
    expect(queryClient.getQueryData(locationKeys.layout('loc-1'))).toEqual({
      layout: after,
      etag: '"8"'
    });
    expect(mockedGetLayout).not.toHaveBeenCalled();
  });

  it('sends the ETag of the first response on a second save', async () => {
    mockedUpdate
      .mockResolvedValueOnce({ layout: after, etag: '"8"' })
      .mockResolvedValueOnce({ layout: after, etag: '"9"' });
    const { result } = renderSave();

    await act(() => result.current.save(REQUEST));
    await act(() => result.current.save(REQUEST));

    expect(mockedUpdate).toHaveBeenLastCalledWith('loc-1', REQUEST.body, '"8"');
  });

  it('invalidates the beds and the anomaly outlook of the location', async () => {
    mockedUpdate.mockResolvedValueOnce({ layout: after, etag: '"8"' });
    const { result, invalidate } = renderSave();

    await act(() => result.current.save(REQUEST));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: bedKeys.all('') });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: locationKeys.anomalyOutlook('', 'loc-1')
    });
  });

  it('compares the adjusted beds with the draft rotation, not the payload', async () => {
    mockedUpdate.mockResolvedValueOnce({ layout: after, etag: '"8"' });
    const { result } = renderSave();

    const outcome = await act(() => result.current.save(REQUEST));

    expect(REQUEST.body.beds?.[0]).not.toHaveProperty('rotation');
    expect(outcome).toMatchObject({ kind: 'saved', adjustedIds: [] });
  });

  it('reports the beds the server moved', async () => {
    const moved = buildLocationLayout({
      ...after,
      placedBeds: [
        buildPlacedBed({ id: BED_ID, position: { x: 0, y: 0 }, rotation: 90 })
      ]
    });
    mockedUpdate.mockResolvedValueOnce({ layout: moved, etag: '"8"' });
    const { result } = renderSave();

    const outcome = await act(() => result.current.save(REQUEST));

    expect(outcome).toMatchObject({ adjustedIds: [BED_ID] });
    expect(toastStore.getSnapshot()).toContainEqual(
      expect.objectContaining({
        variant: 'info',
        message:
          'Se ajustaron las posiciones de estos bancales al guardar: Tomates.'
      })
    );
  });

  it('reports the beds that become greenhouse', async () => {
    mockedUpdate.mockResolvedValueOnce({ layout: after, etag: '"8"' });
    const { result } = renderSave();

    const outcome = await act(() => result.current.save(REQUEST));

    expect(outcome).toMatchObject({
      environmentChanges: [{ id: BED_ID, name: 'Tomates' }]
    });
    expect(toastStore.getSnapshot()).toContainEqual(
      expect.objectContaining({
        variant: 'info',
        message: 'El bancal «Tomates» pasa a «Invernadero».'
      })
    );
  });

  it.each([
    ['a 412', new PreconditionFailedError()],
    [
      'a 409 concurrentModification',
      conflict({ conflictType: 'concurrentModification' })
    ]
  ])(
    'reloads the layout once and keeps the draft on %s',
    async (_case, error) => {
      mockedUpdate.mockRejectedValueOnce(error);
      mockedGetLayout.mockResolvedValueOnce({ layout: after, etag: '"9"' });
      const { result, onReloaded } = renderSave();

      const outcome = await act(() => result.current.save(REQUEST));

      expect(outcome.kind).toBe('concurrent');
      expect(mockedUpdate).toHaveBeenCalledTimes(1);
      expect(mockedGetLayout).toHaveBeenCalledTimes(1);
      expect(onReloaded.mock.calls).toEqual([[LAYOUT_RELOADS.refreshed]]);
    }
  );

  it.each([
    [
      'bedOverlap',
      { conflictType: 'bedOverlap', bedId: BED_ID, otherBedId: OTHER_BED_ID },
      { bedIds: [BED_ID, OTHER_BED_ID], greenhouseIds: [] }
    ],
    [
      'greenhouseOverlap',
      {
        conflictType: 'greenhouseOverlap',
        greenhouseId: GREENHOUSE_ID,
        otherGreenhouseId: OTHER_GREENHOUSE_ID
      },
      { bedIds: [], greenhouseIds: [GREENHOUSE_ID, OTHER_GREENHOUSE_ID] }
    ],
    [
      'structureBoundary',
      {
        conflictType: 'structureBoundary',
        bedId: BED_ID,
        greenhouseId: GREENHOUSE_ID
      },
      { bedIds: [BED_ID], greenhouseIds: [GREENHOUSE_ID] }
    ]
  ])(
    'marks the ids of a %s and keeps the draft',
    async (_case, errors, marks) => {
      mockedUpdate.mockRejectedValueOnce(conflict(errors));
      const { result, onReloaded } = renderSave();

      const outcome = await act(() => result.current.save(REQUEST));

      expect(outcome.kind).toBe('ruleConflict');
      expect([...result.current.serverMarks.bedIds]).toEqual(marks.bedIds);
      expect([...result.current.serverMarks.greenhouseIds]).toEqual(
        marks.greenhouseIds
      );
      expect(onReloaded).not.toHaveBeenCalled();
      expect(mockedGetLayout).not.toHaveBeenCalled();
    }
  );

  it.each([
    ['a 409 without conflictType', conflict({})],
    ['a 400', new ApiError('Bad request', 400, { beds: 'invalid' })]
  ])('gives error on %s', async (_case, error) => {
    mockedUpdate.mockRejectedValueOnce(error);
    const { result } = renderSave();

    const outcome = await act(() => result.current.save(REQUEST));

    expect(outcome.kind).toBe('error');
    expect(result.current.serverMarks.bedIds.size).toBe(0);
  });

  describe('conflict toast', () => {
    const errorMessages = () =>
      toastStore
        .getSnapshot()
        .filter((toast) => toast.variant === 'error')
        .map((toast) => toast.message);

    it('shows a single conflict toast however many times it is raised', () => {
      const { result } = renderSave();

      act(() => result.current.showConflict('Primero'));
      act(() => result.current.showConflict('Segundo'));

      expect(errorMessages()).toEqual(['Segundo']);
    });

    it('removes the conflict toast when asked', () => {
      const { result } = renderSave();

      act(() => result.current.showConflict('Cruce'));
      act(() => result.current.dismissConflict());

      expect(errorMessages()).toEqual([]);
    });

    it('replaces the toast of a rule rejection on the next one', async () => {
      const rejection = conflict({
        conflictType: 'structureBoundary',
        bedId: BED_ID,
        greenhouseId: GREENHOUSE_ID
      });
      mockedUpdate.mockRejectedValueOnce(rejection);
      mockedUpdate.mockRejectedValueOnce(rejection);
      const { result } = renderSave();

      await act(() => result.current.save(REQUEST));
      await act(() => result.current.save(REQUEST));

      expect(errorMessages()).toHaveLength(1);
    });

    it('removes the conflict and error toasts after a successful save', async () => {
      mockedUpdate.mockRejectedValueOnce(new Error('offline'));
      mockedUpdate.mockResolvedValueOnce({ layout: after, etag: '"8"' });
      const { result } = renderSave();

      act(() => result.current.showConflict('Cruce'));
      await act(() => result.current.save(REQUEST));
      expect(errorMessages()).toHaveLength(2);
      await act(() => result.current.save(REQUEST));

      expect(errorMessages()).toEqual([]);
    });
  });
});
