import { consolidateBedSpecies } from '../../../src/services/pdf/bedPdfSpeciesConsolidator';
import type { PlantNumbers } from '../../../src/shared/utils/plantNumbers';
import { buildCropPlacementItem } from '../../fixtures/plantInstances/buildPlantInstance';

const NO_NUMBERS: PlantNumbers = new Map();

describe('consolidateBedSpecies', () => {
  it('returns empty summary and markers for an empty bed', () => {
    const result = consolidateBedSpecies([], NO_NUMBERS);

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

    const result = consolidateBedSpecies(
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
      count: 2
    });
    expect(result.summary[1]).toMatchObject({
      plantId: 'lettuce',
      count: 1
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

    const result = consolidateBedSpecies(crops, NO_NUMBERS);

    expect(result.markers).toHaveLength(2);
    expect(result.markers[0]).toMatchObject({
      cropId: 'a',
      speciesKey: '1',
      xCm: 10,
      yCm: 20,
      vitalRadiusCm: 25
    });
    expect(result.markers[1].speciesKey).toBe('1');
  });

  it('carries scientific and family names when the crop provides them', () => {
    const crops = [
      buildCropPlacementItem({
        plantId: 'tomato',
        scientificName: 'Solanum lycopersicum',
        familyName: 'Solanáceas'
      })
    ];

    const result = consolidateBedSpecies(crops, NO_NUMBERS);

    expect(result.summary[0].scientificName).toBe('Solanum lycopersicum');
    expect(result.summary[0].familyName).toBe('Solanáceas');
  });

  it('normalizes a missing family name to null', () => {
    const crops = [
      buildCropPlacementItem({ plantId: 'tomato', familyName: undefined })
    ];

    const result = consolidateBedSpecies(crops, NO_NUMBERS);

    expect(result.summary[0].familyName).toBeNull();
  });

  it('normalizes a missing scientific name to null', () => {
    const crops = [
      buildCropPlacementItem({ plantId: 'tomato', scientificName: undefined })
    ];

    const result = consolidateBedSpecies(crops, NO_NUMBERS);

    expect(result.summary[0].scientificName).toBeNull();
  });

  it('uses the numbers of the plan and lists the plants by number', () => {
    const crops = [
      buildCropPlacementItem({ id: 'a', plantId: 'tomato' }),
      buildCropPlacementItem({ id: 'b', plantId: 'lettuce' })
    ];

    const result = consolidateBedSpecies(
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
});
