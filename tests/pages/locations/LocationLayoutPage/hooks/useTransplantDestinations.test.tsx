import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SharedLocationContext } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sharedLocation';
import { useTransplantDestinations } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantDestinations';
import { getBedList } from '../../../../../src/services/beds.service';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { buildBed } from '../../../../fixtures/beds/buildBed';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import {
  TEST_USER_ID,
  createProvidersWrapper
} from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));

const mockedGetBedList = vi.mocked(getBedList);

function locatedBed(id: string, name: string) {
  return buildBed({
    id,
    name,
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto' },
    bedType: 'raised_bed',
    position: { x: 0, y: 0 }
  });
}

const BEDS = [locatedBed('bed-1', 'Tomates'), locatedBed('bed-2', 'Lechugas')];

function setup(
  enabled = true,
  selectionBedIds: ReadonlySet<string> = new Set<string>()
) {
  const queryClient = createTestQueryClient();
  const view = renderHook(
    ({ isEnabled }) =>
      useTransplantDestinations({
        enabled: isEnabled,
        currentLocationId: 'loc-1',
        layoutBeds: [],
        selectionBedIds
      }),
    {
      wrapper: createProvidersWrapper(queryClient),
      initialProps: { isEnabled: enabled }
    }
  );
  return { ...view, queryClient };
}

function bedNames(
  groups: ReturnType<typeof useTransplantDestinations>['groups']
) {
  return groups.flatMap((group) => group.beds.map((bed) => bed.name));
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useTransplantDestinations', () => {
  it('does not read the beds while disabled', () => {
    setup(false);

    expect(mockedGetBedList).not.toHaveBeenCalled();
  });

  it('reads the beds with their location once under its own key', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { queryClient } = setup();

    await waitFor(() =>
      expect(
        queryClient.getQueryData(bedKeys.withLocation(TEST_USER_ID))
      ).toEqual(BEDS)
    );
    expect(mockedGetBedList).toHaveBeenCalledExactlyOnceWith({
      include: 'location'
    });
  });

  it('exposes the loading state while the beds are pending', () => {
    mockedGetBedList.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();

    expect(result.current.query.isLoading).toBe(true);
    expect(mockedGetBedList).toHaveBeenCalledTimes(1);
  });

  it('puts the beds of the current location in its own group', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup();

    await waitFor(() => expect(result.current.groups).toHaveLength(1));
    expect(result.current.groups[0].isCurrent).toBe(true);
    expect(result.current.groups[0].beds.map((bed) => bed.placement)).toEqual([
      'here',
      'here'
    ]);
  });

  it('leaves the beds of the selection out of the destinations', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup(true, new Set(['bed-1']));

    await waitFor(() =>
      expect(bedNames(result.current.groups)).toEqual(['Lechugas'])
    );
  });

  it('applies the search 300 ms after the last change', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup();
    await waitFor(() =>
      expect(bedNames(result.current.groups)).toHaveLength(2)
    );
    vi.useFakeTimers();

    act(() => result.current.setSearch('lech'));
    act(() => vi.advanceTimersByTime(299));
    expect(bedNames(result.current.groups)).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1));

    expect(bedNames(result.current.groups)).toEqual(['Lechugas']);
  });

  it('drops a removed destination from the groups', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup();
    await waitFor(() =>
      expect(bedNames(result.current.groups)).toHaveLength(2)
    );

    act(() => result.current.removeDestination('bed-1'));

    expect(bedNames(result.current.groups)).toEqual(['Lechugas']);
  });

  it('exposes the error of the query', async () => {
    mockedGetBedList.mockRejectedValue(new Error('offline'));
    const { result } = setup();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
  });

  it('offers only the beds of the plan in a shared location', () => {
    const queryClient = createTestQueryClient();
    const Providers = createProvidersWrapper(queryClient);
    const { result } = renderHook(
      () =>
        useTransplantDestinations({
          enabled: true,
          currentLocationId: 'loc-1',
          layoutBeds: [
            {
              id: 'bed-9',
              name: 'Pimientos',
              width: 100,
              height: 100,
              shape: { kind: 'rectangle' },
              bedType: 'raised_bed',
              position: { x: 0, y: 0 },
              rotation: 0
            }
          ],
          selectionBedIds: new Set<string>()
        }),
      {
        wrapper: ({ children }) => (
          <Providers>
            <SharedLocationContext value={{ id: 'loc-1', name: 'Huerto' }}>
              {children}
            </SharedLocationContext>
          </Providers>
        )
      }
    );

    expect(bedNames(result.current.groups)).toEqual(['Pimientos']);
    expect(result.current.isLoading).toBe(false);
    expect(mockedGetBedList).not.toHaveBeenCalled();
  });
});
