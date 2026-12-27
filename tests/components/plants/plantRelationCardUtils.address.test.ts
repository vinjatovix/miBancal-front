import { describe, expect, it } from 'vitest';

import { getCompanionLink } from '../../../src/components/plants/PlantRelationCard/plantRelationCard.utils';

describe('getCompanionLink', () => {
  it.each([
    ['a plant slug', 'plant', 'menta ñ', '/plants/menta%20%C3%B1'],
    ['a plant id with an empty slug', 'plant', '', '/plants/companion'],
    ['a plant id without a slug', 'plant', undefined, '/plants/companion'],
    ['a family slug', 'family', 'liliáceas', '/families/lili%C3%A1ceas']
  ] as const)('builds the address from %s', (_case, scope, slug, expected) => {
    expect(
      getCompanionLink({ id: 'companion', scope, slug, isAvailable: true })
    ).toBe(expected);
  });

  it('gives no link to a family without a slug', () => {
    expect(
      getCompanionLink({ id: 'companion', scope: 'family', isAvailable: true })
    ).toBeNull();
  });
});
