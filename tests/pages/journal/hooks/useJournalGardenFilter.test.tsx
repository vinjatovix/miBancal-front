import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter, type NavigationType } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { useJournalGardenFilter } from '../../../../src/pages/journal/hooks/useJournalGardenFilter';
import { useJournalSearch } from '../../../../src/pages/journal/hooks/useJournalSearch';
import {
  LOCATION_PERMISSIONS,
  type LocationPermission
} from '../../../../src/types/Location/Location';
import {
  LOG_ABSENT_BED_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogGardenState,
  buildOtherLogBed
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import LocationProbe from '../../reminders/LocationProbe';

const { owner, editor } = LOCATION_PERMISSIONS;
const SHARED_LOCATION = buildLocation({ id: 'loc-shared', permission: editor });
const SHARED_LOCATIONS = new Map([[SHARED_LOCATION.id, SHARED_LOCATION]]);

function buildGarden(
  overrides: Partial<LogGarden> = {},
  ownPermission?: LocationPermission
): LogGarden {
  return buildLogGardenState(
    { locationsById: SHARED_LOCATIONS, ...overrides },
    {
      beds: [
        buildLogBed({ permission: ownPermission }),
        buildOtherLogBed({ permission: editor })
      ]
    }
  );
}

const LOADING_GARDEN = buildLogGardenState({ status: 'loading' }, { beds: [] });

function renderFilter(route: string, initialGarden = buildGarden()) {
  const probe = {
    search: '',
    navigationType: undefined as NavigationType | undefined
  };
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe
        onLocation={(search, navigationType) => {
          probe.search = search;
          probe.navigationType = navigationType;
        }}
      />
      {children}
    </MemoryRouter>
  );
  const view = renderHook(
    ({ garden }) => useJournalGardenFilter(useJournalSearch(), garden),
    { wrapper, initialProps: { garden: initialGarden } }
  );
  return { ...view, probe };
}

describe('useJournalGardenFilter', () => {
  it.each([
    ['a shared location', '/journal', SHARED_LOCATIONS, true],
    ['no shared location', '/journal', new Map(), false],
    ['only the address', '/journal?permission=owner', new Map(), true]
  ])('with %s, decides if it is offered', (_case, route, shared, isOffered) => {
    const garden = buildGarden({ locationsById: shared });

    const { result } = renderFilter(route, garden);

    expect(result.current.isOffered).toBe(isOffered);
  });

  it('stays offered when only the beds of a shared location fail', () => {
    const garden = buildGarden({ sharedError: new Error('beds') });

    const { result } = renderFilter('/journal', garden);

    expect(result.current.isOffered).toBe(true);
  });

  it.each([
    ['', [LOG_BED_ID, LOG_OTHER_BED_ID]],
    ['?permission=owner', [LOG_BED_ID]],
    ['?permission=editor', [LOG_OTHER_BED_ID]]
  ])('with the address «%s», offers its beds', (search, expected) => {
    const { result } = renderFilter(`/journal${search}`);

    expect(result.current.beds.map(({ id }) => id)).toEqual(expected);
    expect([...result.current.bedIds]).toEqual(expected);
  });

  it.each([undefined, owner])(
    'treats a bed with the permission %s as owned',
    (permission) => {
      const garden = buildGarden({}, permission);

      const { result } = renderFilter('/journal?permission=owner', garden);

      expect(result.current.beds.map(({ id }) => id)).toEqual([LOG_BED_ID]);
    }
  );

  it('drops an address bed outside the gardens once it is known', async () => {
    const route = `/journal?bed=${LOG_BED_ID}&permission=editor&logCrop=${LOG_CROP_ID}`;
    const { probe, rerender } = renderFilter(route, LOADING_GARDEN);
    expect(probe.search).toContain(LOG_BED_ID);

    rerender({ garden: buildGarden() });

    await waitFor(() => expect(probe.search).toBe('?permission=editor'));
    expect(probe.navigationType).toBe('REPLACE');
  });

  it('keeps an address bed that nobody knows', () => {
    const { probe } = renderFilter(
      `/journal?bed=${LOG_ABSENT_BED_ID}&permission=editor`
    );

    expect(probe.search).toBe(`?bed=${LOG_ABSENT_BED_ID}&permission=editor`);
    expect(probe.navigationType).toBe('POP');
  });

  it.each([
    ['a bed and a crop that fit', LOG_BED_ID, LOG_CROP_ID, owner, true],
    ['a bed that does not fit', LOG_BED_ID, LOG_CROP_ID, editor, false],
    ['a bed that nobody knows', LOG_ABSENT_BED_ID, LOG_CROP_ID, editor, false]
  ])('choosing with %s, keeps only what fits', async (...row) => {
    const [, bed, crop, permission, isKept] = row;
    const { result, probe } = renderFilter(
      `/journal?bed=${bed}&logCrop=${crop}`
    );

    act(() => result.current.choose(permission));

    await waitFor(() =>
      expect(probe.search).toBe(
        isKept
          ? `?bed=${bed}&permission=${permission}&logCrop=${crop}`
          : `?permission=${permission}`
      )
    );
    expect(probe.navigationType).toBe('PUSH');
  });

  it('keeps a crop that fits when no bed is chosen', async () => {
    const { result, probe } = renderFilter(`/journal?logCrop=${LOG_CROP_ID}`);

    act(() => result.current.choose(owner));

    await waitFor(() =>
      expect(probe.search).toBe(`?permission=owner&logCrop=${LOG_CROP_ID}`)
    );
  });

  it('keeps the crop when it goes back to every garden', async () => {
    const { result, probe } = renderFilter(
      `/journal?permission=owner&logCrop=${LOG_CROP_ID}`
    );

    act(() => result.current.seeAll());

    await waitFor(() => expect(probe.search).toBe(`?logCrop=${LOG_CROP_ID}`));
  });
});
