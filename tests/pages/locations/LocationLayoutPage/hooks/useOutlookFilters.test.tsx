import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import {
  type OutlookFilterOption,
  type UseOutlookFiltersResult,
  useOutlookFilters
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useOutlookFilters';

const OUTDOOR_BED: OutlookFilterOption = {
  id: 'bed-1',
  name: 'Bancal Huerto 1',
  environment: 'outdoor'
};

const GREENHOUSE_BED: OutlookFilterOption = {
  id: 'bed-2',
  name: 'Invernadero Principal',
  environment: 'greenhouse'
};

const INDOOR_BED: OutlookFilterOption = {
  id: 'bed-3',
  name: 'Bancal Interior Casa',
  environment: 'indoor'
};

const TEST_BEDS: readonly OutlookFilterOption[] = [
  OUTDOOR_BED,
  GREENHOUSE_BED,
  INDOOR_BED
];

const INDOOR_ONLY_BEDS: readonly OutlookFilterOption[] = [
  { id: 'indoor-1', name: 'Interior 1', environment: 'indoor' },
  { id: 'indoor-2', name: 'Interior 2', environment: 'indoor' }
];

const OUTLOOK_URL = '/locations/loc-1/layout?tab=plagas';

function renderFilters(
  initialEntry: string,
  availableBeds: readonly OutlookFilterOption[] = TEST_BEDS
) {
  let latestLocation: ReturnType<typeof useLocation> | undefined;
  let latestNavigationType: ReturnType<typeof useNavigationType> | undefined;

  function LocationSpy() {
    latestLocation = useLocation();
    latestNavigationType = useNavigationType();
    return null;
  }

  const hook = renderHook(() => useOutlookFilters(availableBeds), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter initialEntries={[initialEntry]}>
        <LocationSpy />
        {children}
      </MemoryRouter>
    )
  });

  return {
    ...hook,
    getSearch: () => latestLocation?.search ?? '',
    getNavigationType: () => latestNavigationType
  };
}

describe('useOutlookFilters - reading the address', () => {
  it.each([
    ['no scope', '', 'crops'],
    ['the my crops scope', '&scope=crops', 'crops'],
    ['the whole area scope', '&scope=all', 'all'],
    ['an unknown scope', '&scope=invalid', 'crops']
  ])('reads the scope from an address with %s', (_case, query, expected) => {
    const { result } = renderFilters(`${OUTLOOK_URL}${query}`);

    expect(result.current.filterState.scope).toBe(expected);
  });

  it.each([
    ['a bed of the location', '&bed=bed-2', 'bed-2'],
    ['a bed outside the location', '&bed=non-existent-bed', null],
    ['no bed', '', null]
  ])('reads the bed from an address with %s', (_case, query, expected) => {
    const { result } = renderFilters(`${OUTLOOK_URL}${query}`);

    expect(result.current.filterState.bedId).toBe(expected);
  });

  it.each([
    ['no bed chosen among mixed beds', '', TEST_BEDS, false],
    ['an outdoor bed chosen', '&bed=bed-1', TEST_BEDS, false],
    ['the indoor bed chosen', '&bed=bed-3', TEST_BEDS, true],
    ['a location with only indoor beds', '', INDOOR_ONLY_BEDS, true]
  ])(
    'decides whether the scope is indoor with %s',
    (_case, query, beds, expected) => {
      const { result } = renderFilters(`${OUTLOOK_URL}${query}`, beds);

      expect(result.current.filterState.isIndoorScope).toBe(expected);
    }
  );
});

describe('useOutlookFilters - writing the address', () => {
  it.each<[string, string, (filters: UseOutlookFiltersResult) => void, string]>(
    [
      [
        'writes the whole area scope',
        '',
        (filters) => filters.setScope('all'),
        '?tab=plagas&scope=all'
      ],
      [
        'drops the scope when going back to my crops',
        '&scope=all',
        (filters) => filters.setScope('crops'),
        '?tab=plagas'
      ],
      [
        'writes the chosen bed',
        '',
        (filters) => filters.setBedId('bed-1'),
        '?tab=plagas&bed=bed-1'
      ],
      [
        'drops the bed when every bed is chosen',
        '&bed=bed-1',
        (filters) => filters.setBedId(null),
        '?tab=plagas'
      ]
    ]
  )('%s', (_case, query, change, expected) => {
    const { result, getSearch } = renderFilters(`${OUTLOOK_URL}${query}`);

    act(() => change(result.current));

    expect(getSearch()).toBe(expected);
  });

  it.each<[string, (filters: UseOutlookFiltersResult) => void]>([
    ['scope', (filters) => filters.setScope('all')],
    ['bed', (filters) => filters.setBedId('bed-1')]
  ])(
    'replaces the history entry instead of adding one when the %s changes',
    (_filter, change) => {
      const { result, getNavigationType } = renderFilters(OUTLOOK_URL);

      act(() => change(result.current));

      expect(getNavigationType()).toBe('REPLACE');
    }
  );
});
