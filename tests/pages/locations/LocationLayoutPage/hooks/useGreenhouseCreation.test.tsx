import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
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
    act(() => result.current.open());

    await act(async () => result.current.submit(VALUES, REQUEST_ID));
    rerender({ ...params, placedGreenhouses: [created()] });

    expect(mockedCreate).toHaveBeenCalledWith('loc-1', {
      id: REQUEST_ID,
      ...VALUES,
      position: { x: 200, y: 350 },
      rotation: 0
    });
    expect(params.selectGreenhouse).toHaveBeenCalledWith(REQUEST_ID);
    expect(params.onFitToView).toHaveBeenCalledTimes(0);
    expect(result.current.isOpen).toBe(false);
    expect(toastStore.getSnapshot().map((toast) => toast.message)).toContain(
      'Invernadero «Norte» añadido.'
    );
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

  it('keeps the dialog open with the rule error', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'greenhouseOverlap',
        greenhouseId: 'other'
      })
    );
    const { result } = renderCreation({ nameOf: () => 'Sur' });
    act(() => result.current.open());

    await act(async () => result.current.submit(VALUES, REQUEST_ID));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.error).toBe(
      'El invernadero se solaparía con el invernadero «Sur».'
    );
  });
});
