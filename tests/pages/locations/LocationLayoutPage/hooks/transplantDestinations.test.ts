import { describe, expect, it } from 'vitest';

import {
  buildDestinationGroups,
  DESTINATION_KINDS,
  destinationsOf,
  type DestinationQuery
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import type { Bed } from '../../../../../src/types/Bed/Bed';
import { buildBed } from '../../../../fixtures/beds/buildBed';

const HERE = 'loc-here';
const OTHER = 'loc-other';
const PLACED = { x: 10, y: 10 };
const NOTHING: ReadonlySet<string> = new Set();

function bed(
  id: string,
  name: string,
  locationId: string | null,
  overrides: Partial<Bed> = {}
): Bed {
  return buildBed({
    id,
    name,
    locationId,
    position: PLACED,
    bedType: 'raised_bed',
    location: locationId
      ? { id: locationId, name: locationId === HERE ? 'Huerto' : 'Terraza' }
      : null,
    ...overrides
  });
}

function offered(
  beds: readonly Bed[],
  overrides: Partial<Omit<DestinationQuery, 'beds'>> = {}
) {
  return buildDestinationGroups({
    beds,
    currentLocationId: HERE,
    selectionBedIds: NOTHING,
    removedIds: NOTHING,
    text: '',
    selectedId: null,
    ...overrides
  });
}

function bedIdsOf({ groups }: ReturnType<typeof buildDestinationGroups>) {
  return destinationsOf(groups).map((item) => item.id);
}

describe('buildDestinationGroups', () => {
  it('leaves out deleted beds and beds without location', () => {
    const groups = offered([
      bed('a', 'A', HERE, { deleted: true }),
      bed('b', 'B', null),
      bed('c', 'C', HERE)
    ]);

    expect(bedIdsOf(groups)).toEqual(['c']);
  });

  it.each([null, undefined])(
    'leaves out beds with position %s in every location',
    (position) => {
      const groups = offered([
        bed('a', 'A', HERE, { position }),
        bed('b', 'B', OTHER, { position }),
        bed('c', 'C', OTHER)
      ]);

      expect(bedIdsOf(groups)).toEqual(['c']);
    }
  );

  it('leaves out the beds of the selection and the removed ones', () => {
    const groups = offered(
      [bed('a', 'A', HERE), bed('b', 'B', HERE), bed('c', 'C', HERE)],
      { selectionBedIds: new Set(['a']), removedIds: new Set(['b']) }
    );

    expect(bedIdsOf(groups)).toEqual(['c']);
  });

  it('filters by bed name or location name, ignoring accents', () => {
    const beds = [bed('a', 'Maceta azul', HERE), bed('b', 'Bancal', OTHER)];

    expect(bedIdsOf(offered(beds, { text: 'AZUL' }))).toEqual(['a']);
    expect(bedIdsOf(offered(beds, { text: 'terrazá' }))).toEqual(['b']);
  });

  it('puts the current location first', () => {
    const { groups } = offered([
      bed('a', 'A', OTHER),
      bed('b', 'B', HERE, { location: { id: HERE, name: 'Zona sur' } })
    ]);

    expect(groups.map((group) => [group.locationId, group.isCurrent])).toEqual([
      [HERE, true],
      [OTHER, false]
    ]);
  });

  it('sorts the other groups by location name and then by id', () => {
    const { groups } = offered([
      bed('a', 'A', 'loc-z', { location: { id: 'loc-z', name: 'Balcón' } }),
      bed('b', 'B', 'loc-y', { location: { id: 'loc-y', name: 'Balcón' } }),
      bed('c', 'C', 'loc-x', { location: { id: 'loc-x', name: 'Ático' } })
    ]);

    expect(groups.map((group) => group.locationId)).toEqual([
      'loc-x',
      'loc-y',
      'loc-z'
    ]);
  });

  it('sorts the beds by name and then by id', () => {
    const groups = offered([
      bed('b2', 'Maceta', HERE),
      bed('a1', 'Bancal', HERE),
      bed('b1', 'Maceta', HERE)
    ]);

    expect(bedIdsOf(groups)).toEqual(['a1', 'b1', 'b2']);
  });

  it('drops empty groups', () => {
    const { groups } = offered([bed('a', 'A', OTHER)], {
      selectionBedIds: new Set(['a'])
    });

    expect(groups).toEqual([]);
  });

  it('marks each destination here or elsewhere', () => {
    const { groups } = offered([bed('a', 'A', HERE), bed('b', 'B', OTHER)]);

    expect(destinationsOf(groups).map((item) => item.placement)).toEqual([
      'here',
      'elsewhere'
    ]);
  });

  it('groups the beds of a location by kind and leaves out empty kinds', () => {
    const { groups } = offered([
      bed('pot', 'Maceta', HERE, { bedType: 'container' }),
      bed('tray', 'Bandeja', HERE, { bedType: 'seedbed' }),
      bed('raised', 'Elevado', HERE),
      bed('ground', 'Suelo', HERE, { bedType: 'in_ground' }),
      bed('untyped', 'Zona', HERE, { bedType: null }),
      bed('far', 'Maceta', OTHER, { bedType: 'container' })
    ]);

    expect(
      groups.map(({ kinds }) =>
        kinds.map(({ kind, beds }) => [kind, beds.map((item) => item.id)])
      )
    ).toEqual([
      [
        [DESTINATION_KINDS.beds, ['raised', 'ground', 'untyped']],
        [DESTINATION_KINDS.seedbeds, ['tray']],
        [DESTINATION_KINDS.containers, ['pot']]
      ],
      [[DESTINATION_KINDS.containers, ['far']]]
    ]);
  });

  it('puts the numbers of the names in their natural order', () => {
    expect(
      bedIdsOf(
        offered([bed('a', 'Bancal 10', HERE), bed('b', 'Bancal 2', HERE)])
      )
    ).toEqual(['b', 'a']);
  });

  it.each([
    ['azul', ['pot', 'chosen'], true],
    ['zz', ['chosen'], false]
  ])(
    'keeps the chosen bed while searching %s',
    (text, expectedIds, expectedMatches) => {
      const result = offered(
        [
          bed('chosen', 'Zona', HERE),
          bed('pot', 'Azul', HERE),
          bed('other', 'Norte', HERE)
        ],
        { text, selectedId: 'chosen' }
      );

      expect(bedIdsOf(result)).toEqual(expectedIds);
      expect(result.hasMatches).toBe(expectedMatches);
    }
  );

  it.each([
    ['deleted', { deleted: true }, NOTHING],
    ['removed', {}, new Set(['chosen'])]
  ])(
    'does not keep a chosen bed that was %s',
    (_label, overrides, removedIds) => {
      const result = offered([bed('chosen', 'Zona', HERE, overrides)], {
        removedIds,
        selectedId: 'chosen'
      });

      expect(result).toEqual({ groups: [], hasMatches: false });
    }
  );
});
