import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useGreenhouseMutations } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useGreenhouseMutations';
import {
  createGreenhouse,
  deleteGreenhouse,
  updateGreenhouse
} from '../../../../../src/services/greenhouses.service';
import { getLocationLayout } from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import {
  buildCreateGreenhouseRequest,
  buildGreenhouse,
  buildGreenhouseSummary
} from '../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/greenhouses.service', () => ({
  createGreenhouse: vi.fn(),
  updateGreenhouse: vi.fn(),
  deleteGreenhouse: vi.fn(),
  greenhouseEntityTag: (version: number) => `"${version}"`
}));

vi.mock('../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn()
}));

const mockedCreate = vi.mocked(createGreenhouse);
const mockedGetLayout = vi.mocked(getLocationLayout);

const BED_ID = '22222222-2222-4222-8222-222222222221';
const NEW_ID = '66666666-6666-4666-8666-666666666669';
const OTHER_GREENHOUSE_ID = '66666666-6666-4666-8666-666666666662';

const before = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: BED_ID, name: 'Tomates', environment: 'outdoor' })
  ],
  unplacedBeds: [],
  greenhouses: [
    buildGreenhouseSummary({ id: OTHER_GREENHOUSE_ID, name: 'Sur' })
  ]
});

const after = buildLocationLayout({
  ...before,
  placedBeds: [
    buildPlacedBed({ id: BED_ID, name: 'Tomates', environment: 'greenhouse' })
  ],
  greenhouses: [
    ...before.greenhouses,
    buildGreenhouseSummary({ id: NEW_ID, name: 'Invernadero norte' })
  ]
});

const BODY = buildCreateGreenhouseRequest({ id: NEW_ID });

const NAMES: Record<string, string> = {
  [BED_ID]: 'Tomates',
  [OTHER_GREENHOUSE_ID]: 'Sur'
};

function renderMutations() {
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
    () =>
      useGreenhouseMutations({
        locationId: 'loc-1',
        nameOf: (id) => NAMES[id] ?? id
      }),
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      )
    }
  );
  return { ...rendered, invalidate };
}

function messages(): string[] {
  return toastStore.getSnapshot().map((toast) => toast.message);
}

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
  mockedGetLayout.mockResolvedValue({ layout: after, etag: '"8"' });
});

describe('useGreenhouseMutations create', () => {
  it('creates the greenhouse, reloads the layout once and refreshes related data', async () => {
    mockedCreate.mockResolvedValueOnce(buildGreenhouse({ id: NEW_ID }));
    const { result, invalidate } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({ kind: 'done' });
    expect(mockedCreate).toHaveBeenCalledWith('loc-1', BODY);
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: bedKeys.all('') });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: locationKeys.anomalyOutlook('', 'loc-1')
    });
    expect(messages()).toContain('El bancal «Tomates» pasa a «Invernadero».');
  });

  it('returns a rule error naming the overlapped greenhouse', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'greenhouseOverlap',
        greenhouseId: OTHER_GREENHOUSE_ID
      })
    );
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({
      kind: 'rule',
      message: 'El invernadero se solaparía con el invernadero «Sur».'
    });
    expect(mockedGetLayout).not.toHaveBeenCalled();
  });

  it('returns a rule error naming the bed that would cross the wall', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'structureBoundary',
        bedId: BED_ID
      })
    );
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({
      kind: 'rule',
      message: 'El bancal «Tomates» cruzaría la pared del invernadero.'
    });
  });

  it('reloads and reports an unconfirmed create when the id is already taken', async () => {
    mockedCreate.mockRejectedValueOnce(new ApiError('Conflict', 409, {}));
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({ kind: 'unconfirmed' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(messages()).toContain(
      'No pudimos confirmar el alta del invernadero. Hemos recargado el plano.'
    );
  });

  it.each([
    [
      '409 concurrentModification',
      new ApiError('Conflict', 409, { conflictType: 'concurrentModification' })
    ],
    ['412', new PreconditionFailedError()]
  ])('reloads and reports a concurrent change on %s', async (_label, error) => {
    mockedCreate.mockRejectedValueOnce(error);
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({ kind: 'concurrent' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
  });

  it('reloads and returns notFound on 404', async () => {
    mockedCreate.mockRejectedValueOnce(new ApiError('Not found', 404));
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({ kind: 'notFound' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
  });

  it('returns the invalid fields on 400', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Bad request', 400, { width: 'must be positive' })
    );
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome).toEqual({ kind: 'invalid', fields: ['width'] });
  });

  it('returns network without reloading when the request never arrives', async () => {
    mockedCreate.mockRejectedValueOnce(
      new NetworkError(new TypeError('offline'))
    );
    const { result } = renderMutations();

    const outcome = await act(() => result.current.create(BODY));

    expect(outcome.kind).toBe('network');
    expect(mockedGetLayout).not.toHaveBeenCalled();
  });
});

const mockedUpdate = vi.mocked(updateGreenhouse);
const mockedDelete = vi.mocked(deleteGreenhouse);

const EDITED = buildGreenhouseSummary({
  id: OTHER_GREENHOUSE_ID,
  name: 'Sur',
  width: 600,
  height: 300,
  position: { x: 40, y: 50 },
  rotation: 30,
  version: 3
});

describe('useGreenhouseMutations update', () => {
  it('sends only the changed fields with the greenhouse version', async () => {
    mockedUpdate.mockResolvedValueOnce(buildGreenhouse());
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Sur', width: 800, height: 300 })
    );

    expect(outcome).toEqual({ kind: 'done' });
    expect(mockedUpdate).toHaveBeenCalledExactlyOnceWith(
      'loc-1',
      OTHER_GREENHOUSE_ID,
      { width: 800 },
      '"3"'
    );
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
  });

  it('never sends position, rotation or shape', async () => {
    mockedUpdate.mockResolvedValueOnce(buildGreenhouse());
    const { result } = renderMutations();

    await act(() =>
      result.current.update(EDITED, { name: 'Norte', width: 500, height: 250 })
    );

    expect(mockedUpdate.mock.calls[0]?.[2]).toEqual({
      name: 'Norte',
      width: 500,
      height: 250
    });
  });

  it('settles as done and warns when the write succeeds but the reload fails', async () => {
    mockedUpdate.mockResolvedValueOnce(buildGreenhouse());
    mockedGetLayout.mockRejectedValueOnce(new TypeError('offline'));
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Norte', width: 600, height: 300 })
    );

    expect(outcome).toEqual({ kind: 'done' });
    expect(result.current.pending).toBe(false);
    expect(messages()).toEqual([
      'Cambios guardados, pero no pudimos actualizar el plano. Recarga la página para verlo al día.'
    ]);
  });

  it('skips the request when nothing changed', async () => {
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Sur', width: 600, height: 300 })
    );

    expect(outcome).toEqual({ kind: 'done' });
    expect(mockedUpdate).not.toHaveBeenCalled();
    expect(mockedGetLayout).not.toHaveBeenCalled();
  });

  it('announces the beds whose environment changed after the edit', async () => {
    mockedUpdate.mockResolvedValueOnce(buildGreenhouse());
    const { result } = renderMutations();

    await act(() =>
      result.current.update(EDITED, { name: 'Sur', width: 900, height: 300 })
    );

    expect(messages()).toContain('El bancal «Tomates» pasa a «Invernadero».');
  });

  it('returns a rule error naming the bed that would cross the wall', async () => {
    mockedUpdate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'structureBoundary',
        bedId: BED_ID
      })
    );
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Sur', width: 100, height: 300 })
    );

    expect(outcome).toEqual({
      kind: 'rule',
      message: 'El bancal «Tomates» cruzaría la pared del invernadero.'
    });
    expect(mockedGetLayout).not.toHaveBeenCalled();
  });

  it('returns a rule error naming the overlapped greenhouse', async () => {
    mockedUpdate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'greenhouseOverlap',
        greenhouseId: OTHER_GREENHOUSE_ID
      })
    );
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Sur', width: 900, height: 300 })
    );

    expect(outcome).toEqual({
      kind: 'rule',
      message: 'El invernadero se solaparía con el invernadero «Sur».'
    });
  });

  it.each([
    [
      '409 concurrentModification',
      new ApiError('Conflict', 409, { conflictType: 'concurrentModification' })
    ],
    ['409 without a conflict type', new ApiError('Conflict', 409, {})],
    ['412', new PreconditionFailedError()]
  ])('reloads and reports a concurrent change on %s', async (_label, error) => {
    mockedUpdate.mockRejectedValueOnce(error);
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Norte', width: 600, height: 300 })
    );

    expect(outcome).toEqual({ kind: 'concurrent' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(messages()).toContain(
      'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.'
    );
    expect(messages()).not.toContain(
      'No pudimos confirmar el alta del invernadero. Hemos recargado el plano.'
    );
  });

  it('reloads and reports a greenhouse removed elsewhere on 404', async () => {
    mockedUpdate.mockRejectedValueOnce(new ApiError('Not found', 404));
    const { result } = renderMutations();

    const outcome = await act(() =>
      result.current.update(EDITED, { name: 'Norte', width: 600, height: 300 })
    );

    expect(outcome).toEqual({ kind: 'notFound' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(messages()).toContain(
      'El invernadero ya no existe. Hemos recargado el plano.'
    );
  });
});

describe('useGreenhouseMutations remove', () => {
  it('deletes with the greenhouse version and reloads the layout', async () => {
    mockedDelete.mockResolvedValueOnce(undefined);
    const { result, invalidate } = renderMutations();

    const outcome = await act(() => result.current.remove(EDITED));

    expect(outcome).toEqual({ kind: 'done' });
    expect(mockedDelete).toHaveBeenCalledExactlyOnceWith(
      'loc-1',
      OTHER_GREENHOUSE_ID,
      '"3"'
    );
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: bedKeys.all('') });
  });

  it('reloads and reports a greenhouse removed elsewhere on 404', async () => {
    mockedDelete.mockRejectedValueOnce(new ApiError('Not found', 404));
    const { result } = renderMutations();

    const outcome = await act(() => result.current.remove(EDITED));

    expect(outcome).toEqual({ kind: 'notFound' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(messages()).toContain(
      'El invernadero ya no existe. Hemos recargado el plano.'
    );
  });

  it.each([
    ['412', new PreconditionFailedError()],
    [
      '409 concurrentModification',
      new ApiError('Conflict', 409, { conflictType: 'concurrentModification' })
    ],
    ['409 without a conflict type', new ApiError('Conflict', 409, {})]
  ])('reloads and reports a concurrent change on %s', async (_label, error) => {
    mockedDelete.mockRejectedValueOnce(error);
    const { result } = renderMutations();

    const outcome = await act(() => result.current.remove(EDITED));

    expect(outcome).toEqual({ kind: 'concurrent' });
    expect(mockedGetLayout).toHaveBeenCalledTimes(1);
    expect(messages()).toEqual([
      'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.'
    ]);
  });
});
