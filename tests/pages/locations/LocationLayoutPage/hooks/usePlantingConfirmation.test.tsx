import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PlantingToConfirm } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingsToConfirm';
import { usePlantingConfirmation } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePlantingConfirmation';
import { batchUpdatePlantInstances } from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../../src/shared/reactQuery/cultivationLogKeys';
import { plantInstanceKeys } from '../../../../../src/shared/reactQuery/plantInstanceKeys';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../src/shared/toast/toastStore';
import { createDeferred } from '../../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import {
  createProvidersWrapper,
  TEST_USER_ID
} from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchUpdatePlantInstances: vi.fn()
}));

const mockedUpdate = vi.mocked(batchUpdatePlantInstances);

const PLANTED_AT = '2026-05-10';
const BED_NAMES: Readonly<Record<string, string>> = {
  'bed-a': 'Bancal norte',
  'bed-b': 'Bancal sur'
};
const REFRESHED_KEYS = [
  plantInstanceKeys.byBeds(TEST_USER_ID, ['bed-a']),
  plantInstanceKeys.byBeds(TEST_USER_ID, ['bed-b']),
  bedKeys.detail(TEST_USER_ID, 'bed-a'),
  bedKeys.detail(TEST_USER_ID, 'bed-b'),
  cultivationLogKeys.plantings(TEST_USER_ID, {
    from: PLANTED_AT,
    to: PLANTED_AT
  })
];

function nameOfBed(id: string): string {
  return BED_NAMES[id] ?? id;
}

function plantingsIn(bedId: string, count: number): PlantingToConfirm[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${bedId}-${index}`,
    bedId,
    version: index + 2,
    plantedAt: PLANTED_AT
  }));
}

const TWO_BEDS = [...plantingsIn('bed-a', 2), ...plantingsIn('bed-b', 1)];

function itemsOf(plantings: readonly PlantingToConfirm[]) {
  return plantings.map(({ id, version }) => ({
    id,
    version,
    boughtSeedling: { plantedAt: PLANTED_AT }
  }));
}

function sentItems() {
  return mockedUpdate.mock.calls.map(([{ items }]) => items);
}

function shownToasts() {
  return toastStore
    .getSnapshot()
    .map(({ title, message, variant }) => ({ title, message, variant }));
}

function renderConfirmation() {
  const queryClient = createTestQueryClient();
  for (const key of REFRESHED_KEYS) queryClient.setQueryData(key, {});
  const { result } = renderHook(() => usePlantingConfirmation(nameOfBed), {
    wrapper: createProvidersWrapper(queryClient)
  });
  return {
    queryClient,
    result,
    confirm: (plantings: readonly PlantingToConfirm[]) =>
      act(() => result.current.confirm(plantings))
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedUpdate.mockResolvedValue({ data: [] });
});

describe('usePlantingConfirmation', () => {
  it('sends the seedlings of a bed in one request with their version and the same day', async () => {
    const plantings = plantingsIn('bed-a', 6);
    const { confirm } = renderConfirmation();

    await confirm(plantings);

    expect(sentItems()).toEqual([itemsOf(plantings)]);
    expect(shownToasts()).toEqual([
      {
        title: undefined,
        message: '6 plantones anotados en el cuaderno',
        variant: TOAST_VARIANTS.success
      }
    ]);
  });

  it('names a single seedling in the singular', async () => {
    const { confirm } = renderConfirmation();

    await confirm(plantingsIn('bed-a', 1));

    expect(shownToasts()).toMatchObject([
      { message: '1 plantón anotado en el cuaderno' }
    ]);
  });

  it('sends one request for each bed', async () => {
    const { confirm } = renderConfirmation();

    await confirm(TWO_BEDS);

    expect(sentItems()).toEqual([
      itemsOf(plantingsIn('bed-a', 2)),
      itemsOf(plantingsIn('bed-b', 1))
    ]);
  });

  it('sends nothing without seedlings', async () => {
    const { confirm } = renderConfirmation();

    await confirm([]);

    expect(mockedUpdate).not.toHaveBeenCalled();
    expect(shownToasts()).toEqual([]);
  });

  it('names only the second bed when it is the one that fails', async () => {
    mockedUpdate.mockResolvedValueOnce({ data: [] });
    mockedUpdate.mockRejectedValueOnce(new ApiError('Server error', 500));
    const { confirm } = renderConfirmation();

    await confirm(TWO_BEDS);

    expect(shownToasts()).toMatchObject([
      { title: 'Sin confirmar: Bancal sur' }
    ]);
  });

  it('names both beds and stops when the first one fails', async () => {
    mockedUpdate.mockRejectedValueOnce(new ApiError('Server error', 500));
    const { confirm } = renderConfirmation();

    await confirm(TWO_BEDS);

    expect(mockedUpdate).toHaveBeenCalledTimes(1);
    expect(shownToasts()).toMatchObject([
      { title: 'Sin confirmar: Bancal norte y Bancal sur' }
    ]);
  });

  it.each([
    [
      'the connection is lost',
      new NetworkError(new TypeError('Failed to fetch')),
      'No se ha podido conectar. Comprueba tu conexión e inténtalo de nuevo.'
    ],
    [
      'the bed changes at the same time',
      new ApiError('Conflict', 409, {
        conflictType: 'concurrentModification'
      }),
      'El bancal ha cambiado en otro sitio. Revisa los datos y vuelve a pulsar «Ya lo he plantado».'
    ],
    [
      'the version is old',
      new PreconditionFailedError(),
      'El bancal ha cambiado en otro sitio. Revisa los datos y vuelve a pulsar «Ya lo he plantado».'
    ],
    [
      'the server fails',
      new ApiError('Server error', 500),
      'No se han podido anotar los plantones. Inténtalo de nuevo.'
    ]
  ])('explains the failure when %s', async (_label, error, message) => {
    mockedUpdate.mockRejectedValue(error);
    const { confirm } = renderConfirmation();

    await confirm(plantingsIn('bed-a', 1));

    expect(shownToasts()).toEqual([
      {
        title: 'Sin confirmar: Bancal norte',
        message,
        variant: TOAST_VARIANTS.error
      }
    ]);
  });

  it('sends once when it is pressed twice in a row', async () => {
    const response = createDeferred<{ data: [] }>();
    mockedUpdate.mockReturnValue(response.promise);
    const { result } = renderConfirmation();

    let presses: Promise<unknown> = Promise.resolve();
    act(() => {
      presses = Promise.all([
        result.current.confirm(TWO_BEDS.slice(0, 2)),
        result.current.confirm(TWO_BEDS.slice(0, 2))
      ]);
    });
    await waitFor(() => expect(result.current.isConfirming).toBe(true));
    await act(async () => {
      response.resolve({ data: [] });
      await presses;
    });

    expect(mockedUpdate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.isConfirming).toBe(false));
  });

  it('stays busy until the beds and the log are fresh, with the result already shown', async () => {
    const reload = createDeferred<void>();
    const { queryClient, result } = renderConfirmation();
    vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(reload.promise);

    let press: Promise<unknown> = Promise.resolve();
    act(() => {
      press = result.current.confirm(TWO_BEDS);
    });
    await waitFor(() => expect(shownToasts()).toHaveLength(1));

    expect(result.current.isConfirming).toBe(true);

    await act(async () => {
      reload.resolve();
      await press;
    });
    await waitFor(() => expect(result.current.isConfirming).toBe(false));
  });

  it('can be repeated after a failure', async () => {
    mockedUpdate.mockRejectedValueOnce(new ApiError('Server error', 500));
    const { confirm } = renderConfirmation();

    await confirm(plantingsIn('bed-a', 1));
    await confirm(plantingsIn('bed-a', 1));

    expect(mockedUpdate).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a success', () => mockedUpdate.mockResolvedValue({ data: [] })],
    [
      'a failure',
      () => mockedUpdate.mockRejectedValue(new ApiError('Server error', 500))
    ]
  ])('refreshes the beds and the log after %s', async (_label, serve) => {
    serve();
    const { confirm, queryClient } = renderConfirmation();

    await confirm(TWO_BEDS);

    expect(
      REFRESHED_KEYS.map((key) => queryClient.getQueryState(key)?.isInvalidated)
    ).toEqual(REFRESHED_KEYS.map(() => true));
  });
});
