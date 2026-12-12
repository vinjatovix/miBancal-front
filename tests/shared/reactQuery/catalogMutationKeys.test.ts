import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import {
  catalogEditKeys,
  invalidateAnomalyQueries,
  invalidateFamilyQueries,
  invalidateGardenInputQueries,
  invalidatePlantQueries,
  invalidatePlantRelationQueries
} from '../../../src/shared/reactQuery/catalogMutationKeys';
import { layoutCatalogKeys } from '../../../src/shared/reactQuery/layoutCatalogKeys';

describe('catalogEditKeys', () => {
  it('generates consistent plantEdit query key', () => {
    const key = catalogEditKeys.plantEdit('plant-1');

    expect(key).toEqual(['plants', 'edit', 'plant-1']);
  });

  it('generates consistent familyEdit query key', () => {
    const key = catalogEditKeys.familyEdit('solanaceae');

    expect(key).toEqual(['families', 'edit', 'solanaceae']);
  });
});

describe('catalogEditKeys.anomalyEdit', () => {
  it('generates consistent anomalyEdit query key', () => {
    expect(catalogEditKeys.anomalyEdit('pulgon-verde')).toEqual([
      'anomalies',
      'edit',
      'pulgon-verde'
    ]);
  });
});

describe('invalidatePlantQueries', () => {
  it('invalidates plant keys with specific plant ID', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidatePlantQueries(queryClient, 'plant-1');

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['plants'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plants', 'detail', 'plant-1']
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plants', 'edit', 'plant-1']
    });
  });

  it('invalidates general plant keys when plant ID is omitted', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidatePlantQueries(queryClient);

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['plants'] });
  });
});

describe('invalidateFamilyQueries', () => {
  it('invalidates family and dependent plant keys with specific family ID or slug', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateFamilyQueries(queryClient, 'solanaceae');

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['families'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['plants'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['families', 'detail', 'solanaceae']
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['families', 'edit', 'solanaceae']
    });
  });

  it('invalidates general family and plant keys when ID is omitted', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateFamilyQueries(queryClient);

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['families'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['plants'] });
  });
});

describe('invalidateAnomalyQueries', () => {
  it('invalidates anomaly keys with specific slug', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateAnomalyQueries(queryClient, 'pulgon-verde');

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['anomalies'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['anomalies', 'detail', 'pulgon-verde']
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['anomalies', 'edit', 'pulgon-verde']
    });
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: ['plants'] });
  });

  it('invalidates only general anomaly keys when slug is omitted', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateAnomalyQueries(queryClient);

    expect(invalidateSpy).toHaveBeenCalledOnce();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['anomalies'] });
  });
});

describe('catalogEditKeys.gardenInputEdit', () => {
  it('generates consistent gardenInputEdit query key', () => {
    const key = catalogEditKeys.gardenInputEdit('purin-ortiga');

    expect(key).toEqual(['gardenInputs', 'edit', 'purin-ortiga']);
  });
});

describe('invalidateGardenInputQueries', () => {
  it('invalidates garden input keys with specific slug', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateGardenInputQueries(queryClient, 'purin-ortiga');

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['gardenInputs'] });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['gardenInputs', 'detail', 'purin-ortiga']
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['gardenInputs', 'edit', 'purin-ortiga']
    });
    expect(invalidateSpy).not.toHaveBeenCalledWith({ queryKey: ['plants'] });
  });

  it('invalidates only general garden input keys when slug is omitted', async () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await invalidateGardenInputQueries(queryClient);

    expect(invalidateSpy).toHaveBeenCalledOnce();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['gardenInputs'] });
  });
});

describe('layout catalog invalidation', () => {
  const LAYOUT_KEYS = [
    layoutCatalogKeys.plant('p1', 'admin'),
    layoutCatalogKeys.plant('p1', 'public'),
    layoutCatalogKeys.plant('p2', 'public'),
    layoutCatalogKeys.relations('p1', 'admin'),
    layoutCatalogKeys.relations('p1', 'public'),
    layoutCatalogKeys.relations('p2', 'public')
  ] as const;

  function seededClient(): QueryClient {
    const queryClient = new QueryClient();
    for (const key of LAYOUT_KEYS) queryClient.setQueryData(key, null);
    return queryClient;
  }

  function invalidatedKeys(queryClient: QueryClient): readonly unknown[] {
    return LAYOUT_KEYS.filter(
      (key) => queryClient.getQueryState(key)?.isInvalidated
    );
  }

  it('invalidates the layout plant and relations entries of the edited plant', async () => {
    const queryClient = seededClient();

    await invalidatePlantQueries(queryClient, 'p1');

    expect(invalidatedKeys(queryClient)).toEqual([
      layoutCatalogKeys.plant('p1', 'admin'),
      layoutCatalogKeys.plant('p1', 'public'),
      layoutCatalogKeys.relations('p1', 'admin'),
      layoutCatalogKeys.relations('p1', 'public')
    ]);
  });

  it('does not invalidate layout entries when no plant id is given', async () => {
    const queryClient = seededClient();

    await invalidatePlantQueries(queryClient);

    expect(invalidatedKeys(queryClient)).toEqual([]);
  });

  it.each([['p1'], [undefined]])(
    'invalidates every layout relation entry after a relation change (%s)',
    async (plantId) => {
      const queryClient = seededClient();

      await invalidatePlantRelationQueries(queryClient, plantId);

      expect(invalidatedKeys(queryClient)).toEqual([
        layoutCatalogKeys.relations('p1', 'admin'),
        layoutCatalogKeys.relations('p1', 'public'),
        layoutCatalogKeys.relations('p2', 'public')
      ]);
    }
  );

  it('invalidates every layout plant entry after a family change', async () => {
    const queryClient = seededClient();

    await invalidateFamilyQueries(queryClient, 'solanaceas');

    expect(invalidatedKeys(queryClient)).toEqual([
      layoutCatalogKeys.plant('p1', 'admin'),
      layoutCatalogKeys.plant('p1', 'public'),
      layoutCatalogKeys.plant('p2', 'public')
    ]);
  });
});
