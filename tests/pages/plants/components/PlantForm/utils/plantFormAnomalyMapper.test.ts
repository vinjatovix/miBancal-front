import {
  arraysEqual,
  buildAnomalyFormRows,
  buildCreateAnomalies,
  buildUpdateAnomalies,
  filterAnomalyOptions,
  findRetiredSlugs
} from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormAnomalyMapper';
import { initialPlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';
import type { PlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/types';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../../fixtures/anomalies/buildAnomalySummary';
import {
  buildPlant,
  buildPlantWithAnomalies
} from '../../../../../fixtures/plants/buildPlant';

function stateWith(anomalies: string[]): PlantFormState {
  return { ...initialPlantFormState(), anomalies };
}

describe('plantFormAnomalyMapper', () => {
  describe('arraysEqual', () => {
    it('compares by value and order', () => {
      expect(arraysEqual(['a', 'b'], ['a', 'b'])).toBe(true);
      expect(arraysEqual(['a', 'b'], ['b', 'a'])).toBe(false);
      expect(arraysEqual(['a'], ['a', 'b'])).toBe(false);
      expect(arraysEqual([], [])).toBe(true);
    });
  });

  describe('buildCreateAnomalies', () => {
    it('omits an empty list', () => {
      expect(buildCreateAnomalies(stateWith([]))).toBeUndefined();
    });

    it('returns the list in order', () => {
      expect(buildCreateAnomalies(stateWith(['oidio', 'mildiu']))).toEqual([
        'oidio',
        'mildiu'
      ]);
    });
  });

  describe('buildUpdateAnomalies', () => {
    const original = buildPlantWithAnomalies(['mildiu', 'oidio']);

    it('omits an unchanged list', () => {
      expect(
        buildUpdateAnomalies(stateWith(['mildiu', 'oidio']), original)
      ).toBeUndefined();
    });

    it('sends null when a non-empty list is emptied', () => {
      expect(buildUpdateAnomalies(stateWith([]), original)).toBeNull();
    });

    it('omits an empty list when the original had none', () => {
      expect(buildUpdateAnomalies(stateWith([]), buildPlant())).toBeUndefined();
      expect(
        buildUpdateAnomalies(stateWith([]), buildPlantWithAnomalies([]))
      ).toBeUndefined();
    });

    it('sends the whole list in order when it changed', () => {
      expect(
        buildUpdateAnomalies(stateWith(['oidio', 'mildiu']), original)
      ).toEqual(['oidio', 'mildiu']);
      expect(
        buildUpdateAnomalies(stateWith(['mildiu', 'oidio', 'roya']), original)
      ).toEqual(['mildiu', 'oidio', 'roya']);
    });

    it('omits an empty list without an original plant', () => {
      expect(buildUpdateAnomalies(stateWith([]), undefined)).toBeUndefined();
    });

    it('sends the list without an original plant', () => {
      expect(buildUpdateAnomalies(stateWith(['mildiu']), undefined)).toEqual([
        'mildiu'
      ]);
    });
  });

  describe('buildAnomalyFormRows', () => {
    it('takes name and category from summaries or catalog keeping the order', () => {
      const rows = buildAnomalyFormRows(
        ['pulgon-verde', 'mildiu', 'desconocida'],
        [buildAnomalySummary()],
        [
          buildAnomalySummary({
            slug: 'pulgon-verde',
            name: 'Pulgón verde',
            category: 'pest'
          })
        ],
        true
      );

      expect(
        rows.map(({ slug, name, category }) => ({ slug, name, category }))
      ).toEqual([
        { slug: 'pulgon-verde', name: 'Pulgón verde', category: 'pest' },
        { slug: 'mildiu', name: 'Mildiu', category: 'disease' },
        { slug: 'desconocida', name: undefined, category: undefined }
      ]);
    });
  });

  describe('filterAnomalyOptions', () => {
    const catalog = [
      buildAnomalySummary({ scientificName: 'Plasmopara viticola' }),
      buildAnomalySummary({ slug: 'oidio', name: 'Oídio' }),
      buildRetiredAnomalySummary({ slug: 'roya', name: 'Roya' })
    ];

    it('matches name or scientific name without case or accents', () => {
      expect(
        filterAnomalyOptions(catalog, 'OIDIO', []).map((a) => a.slug)
      ).toEqual(['oidio']);
      expect(
        filterAnomalyOptions(catalog, 'plasmo', []).map((a) => a.slug)
      ).toEqual(['mildiu']);
    });

    it('offers only active anomalies not chosen yet', () => {
      expect(
        filterAnomalyOptions(catalog, '', ['mildiu']).map((a) => a.slug)
      ).toEqual(['oidio']);
    });
  });

  describe('retired anomalies', () => {
    it('finds slugs without summary or with a non active status', () => {
      const retired = findRetiredSlugs(
        ['mildiu', 'oidio', 'desconocida'],
        [buildAnomalySummary(), buildRetiredAnomalySummary({ slug: 'oidio' })]
      );

      expect([...retired]).toEqual(['oidio', 'desconocida']);
    });

    it('marks rows as retired only once the summaries have loaded', () => {
      const summaries = [buildRetiredAnomalySummary()];

      const loading = buildAnomalyFormRows(['mildiu', 'x'], [], [], false);
      const loaded = buildAnomalyFormRows(['mildiu', 'x'], summaries, [], true);

      expect(loading.map((row) => row.isRetired)).toEqual([false, false]);
      expect(loaded.map((row) => row.isRetired)).toEqual([true, true]);
    });
  });
});
