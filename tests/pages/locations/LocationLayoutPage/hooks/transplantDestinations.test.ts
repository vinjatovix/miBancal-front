import { describe, expect, it } from 'vitest';

import { buildDestinationGroups } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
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

function bedIdsOf(groups: ReturnType<typeof buildDestinationGroups>) {
  return groups.flatMap((group) => group.beds.map((item) => item.id));
}

describe('buildDestinationGroups', () => {
  it('leaves out deleted beds and beds without location', () => {
    const groups = buildDestinationGroups(
      [
        bed('a', 'A', HERE, { deleted: true }),
        bed('b', 'B', null),
        bed('c', 'C', HERE)
      ],
      HERE,
      NOTHING,
      '',
      NOTHING
    );

    expect(bedIdsOf(groups)).toEqual(['c']);
  });

  it.each([null, undefined])(
    'leaves out beds with position %s in every location',
    (position) => {
      const groups = buildDestinationGroups(
        [
          bed('a', 'A', HERE, { position }),
          bed('b', 'B', OTHER, { position }),
          bed('c', 'C', OTHER)
        ],
        HERE,
        NOTHING,
        '',
        NOTHING
      );

      expect(bedIdsOf(groups)).toEqual(['c']);
    }
  );

  it('leaves out the beds of the selection and the removed ones', () => {
    const groups = buildDestinationGroups(
      [bed('a', 'A', HERE), bed('b', 'B', HERE), bed('c', 'C', HERE)],
      HERE,
      new Set(['a']),
      '',
      new Set(['b'])
    );

    expect(bedIdsOf(groups)).toEqual(['c']);
  });

  it('filters by bed name or location name, ignoring accents', () => {
    const beds = [bed('a', 'Maceta azul', HERE), bed('b', 'Bancal', OTHER)];

    expect(
      bedIdsOf(buildDestinationGroups(beds, HERE, NOTHING, 'AZUL', NOTHING))
    ).toEqual(['a']);
    expect(
      bedIdsOf(buildDestinationGroups(beds, HERE, NOTHING, 'terrazá', NOTHING))
    ).toEqual(['b']);
  });

  it('puts the current location first', () => {
    const groups = buildDestinationGroups(
      [
        bed('a', 'A', OTHER),
        bed('b', 'B', HERE, { location: { id: HERE, name: 'Zona sur' } })
      ],
      HERE,
      NOTHING,
      '',
      NOTHING
    );

    expect(groups.map((group) => [group.locationId, group.isCurrent])).toEqual([
      [HERE, true],
      [OTHER, false]
    ]);
  });

  it('sorts the other groups by location name and then by id', () => {
    const groups = buildDestinationGroups(
      [
        bed('a', 'A', 'loc-z', { location: { id: 'loc-z', name: 'Balcón' } }),
        bed('b', 'B', 'loc-y', { location: { id: 'loc-y', name: 'Balcón' } }),
        bed('c', 'C', 'loc-x', { location: { id: 'loc-x', name: 'Ático' } })
      ],
      HERE,
      NOTHING,
      '',
      NOTHING
    );

    expect(groups.map((group) => group.locationId)).toEqual([
      'loc-x',
      'loc-y',
      'loc-z'
    ]);
  });

  it('sorts the beds by name and then by id', () => {
    const groups = buildDestinationGroups(
      [
        bed('b2', 'Maceta', HERE),
        bed('a1', 'Bancal', HERE),
        bed('b1', 'Maceta', HERE)
      ],
      HERE,
      NOTHING,
      '',
      NOTHING
    );

    expect(bedIdsOf(groups)).toEqual(['a1', 'b1', 'b2']);
  });

  it('drops empty groups', () => {
    const groups = buildDestinationGroups(
      [bed('a', 'A', OTHER)],
      HERE,
      new Set(['a']),
      '',
      NOTHING
    );

    expect(groups).toEqual([]);
  });

  it('marks each destination here or elsewhere', () => {
    const groups = buildDestinationGroups(
      [bed('a', 'A', HERE), bed('b', 'B', OTHER)],
      HERE,
      NOTHING,
      '',
      NOTHING
    );

    expect(
      groups.flatMap((group) => group.beds.map((item) => item.placement))
    ).toEqual(['here', 'elsewhere']);
  });
});
