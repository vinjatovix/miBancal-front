import { describe, expect, it } from 'vitest';

import { layoutCatalogKeys } from '../../../src/shared/reactQuery/layoutCatalogKeys';

function startsWith(key: readonly unknown[], prefix: readonly unknown[]) {
  return prefix.every((part, index) => key[index] === part);
}

describe('layoutCatalogKeys', () => {
  it('roots every key at the layout catalog', () => {
    expect(layoutCatalogKeys.all).toEqual(['layoutCatalog']);
  });

  it('builds plant keys under the plants prefix', () => {
    const key = layoutCatalogKeys.plant('p1', 'admin');

    expect(key).toEqual(['layoutCatalog', 'plant', 'p1', 'admin']);
    expect(layoutCatalogKeys.allPlants()).toEqual(['layoutCatalog', 'plant']);
    expect(startsWith(key, layoutCatalogKeys.allPlants())).toBe(true);
  });

  it('builds a plant prefix shared by every role scope', () => {
    const prefix = layoutCatalogKeys.plantAnyScope('p1');

    expect(startsWith(layoutCatalogKeys.plant('p1', 'admin'), prefix)).toBe(
      true
    );
    expect(startsWith(layoutCatalogKeys.plant('p1', 'public'), prefix)).toBe(
      true
    );
    expect(startsWith(layoutCatalogKeys.plant('p2', 'public'), prefix)).toBe(
      false
    );
  });

  it('builds relation keys under the relations prefix', () => {
    const key = layoutCatalogKeys.relations('p1', 'public');

    expect(key).toEqual(['layoutCatalog', 'relations', 'p1', 'public']);
    expect(layoutCatalogKeys.allRelations()).toEqual([
      'layoutCatalog',
      'relations'
    ]);
    expect(startsWith(key, layoutCatalogKeys.allRelations())).toBe(true);
    expect(startsWith(key, layoutCatalogKeys.allPlants())).toBe(false);
  });

  it('builds a relations prefix shared by every role scope', () => {
    const prefix = layoutCatalogKeys.relationsAnyScope('p1');

    expect(startsWith(layoutCatalogKeys.relations('p1', 'admin'), prefix)).toBe(
      true
    );
    expect(
      startsWith(layoutCatalogKeys.relations('p1', 'public'), prefix)
    ).toBe(true);
    expect(startsWith(layoutCatalogKeys.relations('p2', 'admin'), prefix)).toBe(
      false
    );
  });
});
