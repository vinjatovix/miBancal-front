import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ResolvedGreenhouse } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  useGreenhouseCreation,
  type UseGreenhouseCreationParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useGreenhouseCreation';
import { createGreenhouse } from '../../../../../src/services/greenhouses.service';
import { getLocationLayout } from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import { buildGreenhouse } from '../../../../fixtures/locations/buildGreenhouse';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';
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
const REQUEST_ID = '66666666-6666-4666-8666-666666666669';
const VALUES = { name: 'Norte', width: 600, height: 300 };

function blocker(viewBox: string): ResolvedGreenhouse {
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(' ').map(Number);
  return {
    id: 'blocker',
    name: 'Grande',
    width,
    height,
    position: { x, y },
    rotation: 0
  };
}

function renderCreation(overrides: Partial<UseGreenhouseCreationParams>) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(locationKeys.layout('loc-1'), {
    layout: buildLocationLayout(),
    etag: '"7"'
  });
  const params: UseGreenhouseCreationParams = {
    locationId: 'loc-1',
    viewBox: '0 0 1000 1000',
    placedBeds: [],
    placedGreenhouses: [],
    nameOf: (id) => id,
    selectGreenhouse: vi.fn(),
    onFitToView: vi.fn(),
    ...overrides
  };
  const rendered = renderHook(
    (props: UseGreenhouseCreationParams) => useGreenhouseCreation(props),
    {
      initialProps: params,
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      )
    }
  );
  return { ...rendered, params };
}

function created(): ResolvedGreenhouse {
  const body = mockedCreate.mock.calls[0]?.[1];
  return {
    id: REQUEST_ID,
    ...VALUES,
    position: body?.position ?? { x: 0, y: 0 },
    rotation: 0
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
  mockedGetLayout.mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"8"'
  });
  mockedCreate.mockResolvedValue(buildGreenhouse({ id: REQUEST_ID }));
});

describe('useGreenhouseCreation', () => {
  it('creates the greenhouse centred on the visible area, selects it and does not reframe', async () => {
    const { result, params, rerender } = renderCreation({});

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.submit(VALUES, REQUEST_ID);
    });
    rerender({ ...params, placedGreenhouses: [created()] });

    expect(mockedCreate).toHaveBeenCalledWith('loc-1', {
      id: REQUEST_ID,
      ...VALUES,
      position: { x: 200, y: 350 },
      rotation: 0
    });
    expect(params.selectGreenhouse).toHaveBeenCalledWith(REQUEST_ID);
    expect(params.onFitToView).toHaveBeenCalledTimes(0);
    expect(outcome).toBe('closed');
    expect(toastStore.getSnapshot().map((toast) => toast.message)).toContain(
      'Invernadero «Norte» añadido.'
    );
  });

  it('reports submitting while the creation request runs', async () => {
    let finishCreate: () => void = () => undefined;
    mockedCreate.mockReturnValueOnce(
      new Promise((resolve) => {
        finishCreate = () => resolve(buildGreenhouse({ id: REQUEST_ID }));
      })
    );
    const { result } = renderCreation({});
    expect(result.current.submitting).toBe(false);

    let submission: Promise<string> = Promise.resolve('');
    act(() => {
      submission = result.current.submit(VALUES, REQUEST_ID);
    });

    await waitFor(() => expect(result.current.submitting).toBe(true));
    await act(async () => {
      finishCreate();
      await submission;
    });
    expect(result.current.submitting).toBe(false);
  });

  it('reframes once when the greenhouse lands outside the visible area', async () => {
    const viewBox = '0 0 1000 1000';
    const { result, params, rerender } = renderCreation({
      viewBox,
      placedGreenhouses: [blocker(viewBox)]
    });

    await act(async () => result.current.submit(VALUES, REQUEST_ID));
    expect(params.onFitToView).toHaveBeenCalledTimes(0);
    rerender({
      ...params,
      placedGreenhouses: [blocker(viewBox), created()]
    });
    rerender({
      ...params,
      placedGreenhouses: [blocker(viewBox), created()]
    });

    expect(params.onFitToView).toHaveBeenCalledTimes(1);
    expect(params.onFitToView).toHaveBeenCalledWith([REQUEST_ID]);
  });

  it('keeps the panel with the rule error naming the other greenhouse', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'greenhouseOverlap',
        greenhouseId: 'other'
      })
    );
    const { result } = renderCreation({ nameOf: () => 'Sur' });

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.submit(VALUES, REQUEST_ID);
    });

    expect(outcome).toBe('kept');
    expect(result.current.error).toBe(
      'El invernadero se solaparía con el invernadero «Sur».'
    );
    expect(result.current.invalidFields).toEqual([]);
  });

  it.each([
    [
      'network',
      new NetworkError(new TypeError('offline')),
      'No se ha podido conectar. Comprueba tu conexión e inténtalo de nuevo.'
    ],
    [
      'failed',
      new ApiError('Server error', 500),
      'El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos.'
    ]
  ])(
    'keeps the panel with a %s error message',
    async (_kind, failure, message) => {
      mockedCreate.mockRejectedValueOnce(failure);
      const { result } = renderCreation({});

      let outcome: string | undefined;
      await act(async () => {
        outcome = await result.current.submit(VALUES, REQUEST_ID);
      });

      expect(outcome).toBe('kept');
      expect(result.current.error).toBe(message);
    }
  );

  it('keeps the panel with the server-rejected fields', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Bad request', 400, { width: 'must be positive' })
    );
    const { result } = renderCreation({});

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.submit(VALUES, REQUEST_ID);
    });

    expect(outcome).toBe('kept');
    expect(result.current.invalidFields).toEqual(['width']);
    expect(result.current.error).toBeNull();
  });

  it.each([
    [
      'unconfirmed',
      new ApiError('Conflict', 409, {}),
      'No pudimos confirmar el alta del invernadero. Hemos recargado el plano.'
    ],
    [
      'notFound',
      new ApiError('Not found', 404),
      'No se ha encontrado lo que buscas.'
    ],
    [
      'concurrent',
      new ApiError('Conflict', 409, { conflictType: 'concurrentModification' }),
      'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.'
    ]
  ])(
    'closes the panel and reloads the layout when the result is %s',
    async (_kind, failure, message) => {
      mockedCreate.mockRejectedValueOnce(failure);
      const { result, params } = renderCreation({});

      let outcome: string | undefined;
      await act(async () => {
        outcome = await result.current.submit(VALUES, REQUEST_ID);
      });

      expect(outcome).toBe('closed');
      expect(result.current.error).toBeNull();
      expect(mockedGetLayout).toHaveBeenCalledWith('loc-1');
      expect(toastStore.getSnapshot().map((toast) => toast.message)).toEqual([
        message
      ]);
      expect(params.selectGreenhouse).toHaveBeenCalledTimes(0);
    }
  );

  it.each([
    ['error', new ApiError('Server error', 500), null],
    [
      'invalidFields',
      new ApiError('Bad request', 400, { width: 'positive' }),
      []
    ]
  ] as const)(
    'clears the previous %s when the retry succeeds',
    async (field, failure, cleared) => {
      mockedCreate.mockRejectedValueOnce(failure);
      const { result } = renderCreation({});
      await act(async () => {
        await result.current.submit(VALUES, REQUEST_ID);
      });
      expect(result.current[field]).not.toEqual(cleared);

      let outcome: string | undefined;
      await act(async () => {
        outcome = await result.current.submit(VALUES, REQUEST_ID);
      });

      expect(outcome).toBe('closed');
      expect(result.current[field]).toEqual(cleared);
    }
  );

  it.each([
    ['error', new ApiError('Server error', 500), null],
    [
      'invalidFields',
      new ApiError('Bad request', 400, { height: 'positive' }),
      []
    ]
  ] as const)('clears %s on reset', async (field, failure, cleared) => {
    mockedCreate.mockRejectedValueOnce(failure);
    const { result } = renderCreation({});
    await act(async () => {
      await result.current.submit(VALUES, REQUEST_ID);
    });
    expect(result.current[field]).not.toEqual(cleared);

    act(() => result.current.reset());

    expect(result.current[field]).toEqual(cleared);
  });
});
