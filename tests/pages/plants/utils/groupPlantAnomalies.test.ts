import { groupPlantAnomalies } from '../../../../src/pages/plants/utils/groupPlantAnomalies';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../fixtures/anomalies/buildAnomalySummary';

const mildiu = buildAnomalySummary();
const oidio = buildAnomalySummary({ slug: 'oidio', name: 'Oídio' });
const pulgon = buildAnomalySummary({
  slug: 'pulgon-verde',
  name: 'Pulgón verde',
  category: 'pest'
});
const aranaRoja = buildAnomalySummary({
  slug: 'arana-roja',
  name: 'Araña roja',
  category: 'pest'
});
const golpeDeSol = buildAnomalySummary({
  slug: 'golpe-de-sol',
  name: 'Golpe de sol',
  category: 'disorder'
});

describe('groupPlantAnomalies', () => {
  it('orders the groups as pest, disease and disorder', () => {
    const groups = groupPlantAnomalies(
      ['golpe-de-sol', 'mildiu', 'pulgon-verde'],
      [mildiu, pulgon, golpeDeSol]
    );

    expect(groups.map((group) => group.category)).toEqual([
      'pest',
      'disease',
      'disorder'
    ]);
  });

  it('keeps the plant order inside each group', () => {
    const groups = groupPlantAnomalies(
      ['pulgon-verde', 'oidio', 'arana-roja', 'mildiu'],
      [mildiu, aranaRoja, oidio, pulgon]
    );

    expect(groups).toEqual([
      { category: 'pest', items: [pulgon, aranaRoja] },
      { category: 'disease', items: [oidio, mildiu] }
    ]);
  });

  it('deduplicates repeated slugs keeping the first occurrence', () => {
    const groups = groupPlantAnomalies(
      ['mildiu', 'oidio', 'mildiu'],
      [oidio, mildiu]
    );

    expect(groups).toEqual([{ category: 'disease', items: [mildiu, oidio] }]);
  });

  it('drops slugs without summary and retired anomalies', () => {
    const retired = buildRetiredAnomalySummary({ slug: 'oidio' });

    const groups = groupPlantAnomalies(
      ['desconocida', 'oidio', 'mildiu'],
      [retired, mildiu]
    );

    expect(groups).toEqual([{ category: 'disease', items: [mildiu] }]);
  });

  it('returns no groups when every anomaly is retired', () => {
    const groups = groupPlantAnomalies(
      ['mildiu'],
      [buildRetiredAnomalySummary()]
    );

    expect(groups).toEqual([]);
  });
});
