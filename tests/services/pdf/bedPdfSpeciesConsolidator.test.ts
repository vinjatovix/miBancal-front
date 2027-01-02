import { consolidateBedSpecies } from '../../../src/services/pdf/bedPdfSpeciesConsolidator';
import type { PlantNumbers } from '../../../src/shared/utils/plantNumbers';
import type { CropPlacementItem } from '../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../fixtures/plantInstances/buildPlantInstance';

const NO_NUMBERS: PlantNumbers = new Map();
const TODAY = '2027-01-02';

function consolidate(
  crops: readonly CropPlacementItem[],
  plantNumbers: PlantNumbers,
  sowsInHoles = false
) {
  return consolidateBedSpecies({
    crops,
    plantNumbers,
    today: TODAY,
    sowsInHoles
  });
}

describe('consolidateBedSpecies', () => {
  it('returns empty summary and markers for an empty bed', () => {
    const result = consolidate([], NO_NUMBERS);

    expect(result.summary).toEqual([]);
    expect(result.markers).toEqual([]);
  });

  it('groups the crops of each plant under its number', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'a',
        plantId: 'tomato',
        commonName: 'Tomate'
      }),
      buildCropPlacementItem({
        id: 'b',
        plantId: 'lettuce',
        commonName: 'Lechuga'
      }),
      buildCropPlacementItem({
        id: 'c',
        plantId: 'tomato',
        commonName: 'Tomate'
      })
    ];

    const result = consolidate(
      crops,
      new Map([
        ['tomato', 1],
        ['lettuce', 2]
      ])
    );

    expect(result.summary.map((item) => item.key)).toEqual(['1', '2']);
    expect(result.summary[0]).toMatchObject({
      plantId: 'tomato',
      commonName: 'Tomate',
      spacingCm: 50,
      counts: { planted: 2, planned: 0, toRemove: 0 }
    });
    expect(result.summary[1]).toMatchObject({
      plantId: 'lettuce',
      counts: { planted: 1, planned: 0, toRemove: 0 }
    });
  });

  it('builds one marker per crop sharing its species key', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'a',
        plantId: 'tomato',
        position: { x: 10, y: 20 },
        vitalRadius: 25
      }),
      buildCropPlacementItem({ id: 'c', plantId: 'tomato' })
    ];

    const result = consolidate(crops, NO_NUMBERS);

    expect(result.markers).toHaveLength(2);
    expect(result.markers[0]).toMatchObject({
      id: 'a',
      speciesKey: '1',
      xCm: 10,
      yCm: 20,
      spaceRadiusCm: 25,
      presence: 'planted',
      count: 1
    });
    expect(result.markers[1].speciesKey).toBe('1');
  });

  it('writes the names of the plant starting with a capital letter', () => {
    const crops = [
      buildCropPlacementItem({
        plantId: 'tomato',
        commonName: 'tomate',
        scientificName: 'solanum lycopersicum',
        familyName: 'solanáceas'
      })
    ];

    const result = consolidate(crops, NO_NUMBERS);

    expect(result.summary[0].scientificName).toBe('Solanum lycopersicum');
    expect(result.summary[0].familyName).toBe('Solanáceas');
    expect(result.summary[0].commonName).toBe('Tomate');
  });

  it('normalizes a missing family name to null', () => {
    const crops = [
      buildCropPlacementItem({ plantId: 'tomato', familyName: undefined })
    ];

    const result = consolidate(crops, NO_NUMBERS);

    expect(result.summary[0].familyName).toBeNull();
  });

  it('normalizes a missing scientific name to null', () => {
    const crops = [
      buildCropPlacementItem({ plantId: 'tomato', scientificName: undefined })
    ];

    const result = consolidate(crops, NO_NUMBERS);

    expect(result.summary[0].scientificName).toBeNull();
  });

  it('uses the numbers of the plan and lists the plants by number', () => {
    const crops = [
      buildCropPlacementItem({ id: 'a', plantId: 'tomato' }),
      buildCropPlacementItem({ id: 'b', plantId: 'lettuce' })
    ];

    const result = consolidate(
      crops,
      new Map([
        ['tomato', 7],
        ['lettuce', 2]
      ])
    );

    expect(result.summary.map(({ key, plantId }) => [key, plantId])).toEqual([
      ['2', 'lettuce'],
      ['7', 'tomato']
    ]);
    expect(result.markers.map(({ speciesKey }) => speciesKey)).toEqual([
      '7',
      '2'
    ]);
  });

  it('counts apart planted, planned and finished plants still in the bed', () => {
    const crops = [
      buildCropPlacementItem({ id: 'a', enteredAt: '2026-12-01' }),
      buildCropPlacementItem({ id: 'b', enteredAt: '2027-03-01' }),
      buildCropPlacementItem({ id: 'c', growthStatus: 'dead' }),
      buildCropPlacementItem({ id: 'd', growthStatus: 'harvested' })
    ];

    const { summary, markers } = consolidate(crops, NO_NUMBERS);

    expect(summary[0].counts).toEqual({ planted: 1, planned: 1, toRemove: 2 });
    expect(markers.map(({ presence }) => presence)).toEqual([
      'planted',
      'planned',
      'toRemove',
      'toRemove'
    ]);
    expect(markers.every(({ spaceRadiusCm }) => spaceRadiusCm === 25)).toBe(
      true
    );
  });

  it('draws the seeds of a hole as one marker and counts each of them', () => {
    const crops = [
      buildCropPlacementItem({ id: 'a', holeId: 'h1' }),
      buildCropPlacementItem({ id: 'b', holeId: 'h1' }),
      buildCropPlacementItem({
        id: 'c',
        holeId: 'h2',
        position: { x: 80, y: 40 }
      })
    ];

    const { summary, markers } = consolidate(crops, NO_NUMBERS, true);

    expect(markers.map(({ count }) => count)).toEqual([2, 1]);
    expect(markers.every(({ spaceRadiusCm }) => spaceRadiusCm === null)).toBe(
      true
    );
    expect(summary[0].counts.planted).toBe(3);
  });
});
