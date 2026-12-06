import { describe, expect, it } from 'vitest';

import {
  relationAppliesToPlant,
  scopeMatchesPlant,
  type ScopeMatchSubject
} from '../../../../src/components/beds/associations/utils/botanicalScopeMatching';
import type { RelationTargetScope } from '../../../../src/types/Plants/PlantRelation';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';

const TOMATO: ScopeMatchSubject = {
  plantId: 'tomato',
  genus: 'Solanum',
  familyId: 'solanaceae'
};

const UNKNOWN_PLANT: ScopeMatchSubject = { plantId: 'unknown' };

describe('scopeMatchesPlant', () => {
  it.each<[string, RelationTargetScope, ScopeMatchSubject, boolean]>([
    [
      'plant with the same id',
      { scope: 'plant', value: 'tomato' },
      TOMATO,
      true
    ],
    [
      'plant with another id',
      { scope: 'plant', value: 'basil' },
      TOMATO,
      false
    ],
    [
      'genus with the same genus',
      { scope: 'genus', value: 'Solanum' },
      TOMATO,
      true
    ],
    [
      'genus with another genus',
      { scope: 'genus', value: 'Allium' },
      TOMATO,
      false
    ],
    [
      'genus without value and a plant without genus',
      { scope: 'genus' },
      UNKNOWN_PLANT,
      false
    ],
    [
      'family with the same family',
      { scope: 'family', value: 'solanaceae' },
      TOMATO,
      true
    ],
    [
      'family with another family',
      { scope: 'family', value: 'apiaceae' },
      TOMATO,
      false
    ],
    [
      'family without value and a plant without family',
      { scope: 'family' },
      UNKNOWN_PLANT,
      false
    ],
    ['all with any plant', { scope: 'all' }, UNKNOWN_PLANT, true]
  ])('matches %s → %s', (_label, scope, subject, expected) => {
    expect(scopeMatchesPlant(scope, subject)).toBe(expected);
  });

  it('never matches an unknown scope', () => {
    const scope = {
      scope: 'variety',
      value: 'tomato'
    } as unknown as RelationTargetScope;

    expect(scopeMatchesPlant(scope, TOMATO)).toBe(false);
  });
});

describe('relationAppliesToPlant', () => {
  it('applies when the source matches the plant', () => {
    const relation = buildBatchPlantRelation({
      source: { scope: 'genus', value: 'Solanum' },
      target: { scope: 'plant', value: 'basil' }
    });

    expect(relationAppliesToPlant(relation, TOMATO)).toBe(true);
  });

  it('applies when the target matches the plant', () => {
    const relation = buildBatchPlantRelation({
      source: { scope: 'plant', value: 'basil' },
      target: { scope: 'family', value: 'solanaceae' }
    });

    expect(relationAppliesToPlant(relation, TOMATO)).toBe(true);
  });

  it('does not apply when neither side matches', () => {
    const relation = buildBatchPlantRelation({
      source: { scope: 'plant', value: 'basil' },
      target: { scope: 'genus', value: 'Allium' }
    });

    expect(relationAppliesToPlant(relation, TOMATO)).toBe(false);
  });

  it('matches a plant missing on the server only by id and by all', () => {
    const byId = buildBatchPlantRelation({
      source: { scope: 'plant', value: 'unknown' },
      target: { scope: 'plant', value: 'basil' }
    });
    const byAll = buildBatchPlantRelation({
      source: { scope: 'plant', value: 'basil' },
      target: { scope: 'all' }
    });
    const byGenus = buildBatchPlantRelation({
      source: { scope: 'genus', value: 'Solanum' },
      target: { scope: 'plant', value: 'basil' }
    });

    expect(relationAppliesToPlant(byId, UNKNOWN_PLANT)).toBe(true);
    expect(relationAppliesToPlant(byAll, UNKNOWN_PLANT)).toBe(true);
    expect(relationAppliesToPlant(byGenus, UNKNOWN_PLANT)).toBe(false);
  });
});
