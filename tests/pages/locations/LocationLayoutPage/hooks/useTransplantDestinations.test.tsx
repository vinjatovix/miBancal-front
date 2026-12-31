import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SharedLocationContext } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sharedLocation';
import {
  DESTINATION_KINDS,
  destinationsOf
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import { useTransplantDestinations } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantDestinations';
import { getBedList } from '../../../../../src/services/beds.service';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { buildBed } from '../../../../fixtures/beds/buildBed';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { destinationNames } from '../../../../fixtures/transplantDestinationFixtures';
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
  selectionBedIds: ReadonlySet<string> = new Set<string>(),
  selectedId: string | null = null
) {
  const queryClient = createTestQueryClient();
  const view = renderHook(
    ({ isEnabled }) =>
      useTransplantDestinations({
        enabled: isEnabled,
        currentLocationId: 'loc-1',
        layoutBeds: [],
        selectionBedIds,
        selectedId
      }),
    {
      wrapper: createProvidersWrapper(queryClient),
      initialProps: { isEnabled: enabled }
    }
  );
  return { ...view, queryClient };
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
    expect(
      destinationsOf(result.current.groups).map((bed) => bed.placement)
    ).toEqual(['here', 'here']);
  });

  it('leaves the beds of the selection out of the destinations', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup(true, new Set(['bed-1']));

    await waitFor(() =>
      expect(destinationNames(result.current.groups)).toEqual(['Lechugas'])
    );
  });

  it('applies the search 300 ms after the last change', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup();
    await waitFor(() =>
      expect(destinationNames(result.current.groups)).toHaveLength(2)
    );
    vi.useFakeTimers();

    act(() => result.current.setSearch('lech'));
    act(() => vi.advanceTimersByTime(299));
    expect(destinationNames(result.current.groups)).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1));

    expect(destinationNames(result.current.groups)).toEqual(['Lechugas']);
  });

  it('keeps the chosen destination when the search finds nothing', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup(true, new Set<string>(), 'bed-1');
    await waitFor(() => expect(result.current.hasMatches).toBe(true));
    vi.useFakeTimers();

    act(() => result.current.setSearch('zz'));
    act(() => vi.advanceTimersByTime(300));

    expect(destinationNames(result.current.groups)).toEqual(['Tomates']);
    expect(result.current.hasMatches).toBe(false);
  });

  it('drops a removed destination from the groups', async () => {
    mockedGetBedList.mockResolvedValue(BEDS);
    const { result } = setup();
    await waitFor(() =>
      expect(destinationNames(result.current.groups)).toHaveLength(2)
    );

    act(() => result.current.removeDestination('bed-1'));

    expect(destinationNames(result.current.groups)).toEqual(['Lechugas']);
  });

  it('exposes the error of the query', async () => {
    mockedGetBedList.mockRejectedValue(new Error('offline'));
    const { result } = setup();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
  });

  it('offers only the beds of the plan in a shared location, grouped by kind', () => {
    const queryClient = createTestQueryClient();
    const Providers = createProvidersWrapper(queryClient);
    const layoutBeds = [
      buildResolvedBed({ id: 'pot', name: 'Albahaca', bedType: 'container' }),
      buildResolvedBed({ id: 'bed', name: 'Pimientos', bedType: 'raised_bed' })
    ];
    const { result } = renderHook(
      () =>
        useTransplantDestinations({
          enabled: true,
          currentLocationId: 'loc-1',
          layoutBeds,
          selectionBedIds: new Set<string>(),
          selectedId: null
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

    expect(
      result.current.groups.flatMap((group) =>
        group.kinds.map(({ kind, beds }) => [kind, beds.map((bed) => bed.name)])
      )
    ).toEqual([
      [DESTINATION_KINDS.beds, ['Pimientos']],
      [DESTINATION_KINDS.containers, ['Albahaca']]
    ]);
    expect(result.current.isLoading).toBe(false);
    expect(mockedGetBedList).not.toHaveBeenCalled();
  });
});
