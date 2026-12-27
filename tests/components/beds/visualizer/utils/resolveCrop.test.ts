import { describe, expect, it } from 'vitest';
import {
  resolveCrop,
  resolveFamilyId,
  resolveUnplacedCrop,
  type CropSource
} from '../../../../../src/components/beds/visualizer/utils/resolveCrop';
import { DEFAULT_VITAL_RADIUS_CM } from '../../../../../src/components/beds/visualizer/utils/spatialCollisions';
import type { PlantInstanceResponse } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { PlantLayoutInfo } from '../../../../../src/types/Plants/PlantLayoutInfo';
import { buildLayoutCrop } from '../../../../fixtures/locations/buildLocationLayout';
import { omitKeys } from '../../../../fixtures/omitKeys';

function buildInstance(
  overrides: Partial<PlantInstanceResponse> = {}
): CropSource {
  const instance: PlantInstanceResponse = {
    id: 'instance-1',
    userId: 'user-1',
    bedId: 'bed-1',
    plantId: 'plant-tomato',
    position: { x: 10, y: 20 },
    growthStatus: 'planted',
    instanceStatus: 'active',
    sownAt: '2026-01-01',
    metadata: {
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      createdBy: 'user-1',
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedBy: 'user-1'
    },
    version: 1,
    ...overrides
  };
  return { ...instance, enteredAt: instance.sownAt };
}

describe('resolveCrop', () => {
  it('maps familyId when family is a resolved summary object', () => {
    const plant: PlantLayoutInfo = {
      id: 'plant-tomato',
      identity: {
        name: { primary: 'Tomate' },
        scientificName: 'Solanum lycopersicum',
        genus: 'Solanum',
        family: { id: 'fam-solanaceae', name: 'Solanáceas', slug: 'solanaceae' }
      },
      traits: { spacingCm: { min: 40 } }
    };

    const crop = resolveCrop(buildInstance(), plant);

    expect(crop?.familyId).toBe('fam-solanaceae');
    expect(crop?.familyName).toBe('Solanáceas');
    expect(crop?.genus).toBe('Solanum');
  });

  it('maps familyId but leaves familyName undefined for a bare uuid string', () => {
    const plant: PlantLayoutInfo = {
      id: 'plant-tomato',
      identity: {
        name: { primary: 'Tomate' },
        genus: 'Solanum',
        family: 'fam-solanaceae'
      },
      traits: { spacingCm: { min: 40 } }
    };

    const crop = resolveCrop(buildInstance(), plant);

    expect(crop?.familyId).toBe('fam-solanaceae');
    expect(crop?.familyName).toBeUndefined();
  });

  it('leaves familyId, familyName and genus undefined when plant data is missing', () => {
    const crop = resolveCrop(buildInstance(), undefined);

    expect(crop?.familyId).toBeUndefined();
    expect(crop?.familyName).toBeUndefined();
    expect(crop?.genus).toBeUndefined();
    expect(crop?.commonName).toBe('plant-tomato');
  });

  it('treats a plant missing on the server like missing plant data', () => {
    const crop = resolveCrop(buildInstance(), null);

    expect(crop?.commonName).toBe('plant-tomato');
    expect(crop?.vitalRadius).toBe(DEFAULT_VITAL_RADIUS_CM);
    expect(crop?.genus).toBeUndefined();
    expect(crop?.familyId).toBeUndefined();
  });
});

describe('resolveCrop with a crop read from the layout', () => {
  const plant: PlantLayoutInfo = {
    id: 'plant-tomato',
    identity: {
      name: { primary: 'Tomate' },
      genus: 'Solanum',
      family: { id: 'fam-solanaceae', name: 'Solanáceas', slug: 'solanaceae' }
    },
    traits: { spacingCm: { min: 40 } }
  };

  it('resolves the same placement item as the equivalent plant instance', () => {
    const layoutCrop = buildLayoutCrop({
      id: 'instance-1',
      plantId: 'plant-tomato',
      position: { x: 10, y: 20 },
      growthStatus: 'planted',
      version: 1,
      enteredAt: '2026-01-01'
    });

    expect(
      resolveCrop({ ...layoutCrop, bedId: 'bed-1' }, plant, '"7"')
    ).toEqual(resolveCrop(buildInstance(), plant, '"7"'));
  });

  it('copies the day the crop entered its bed', () => {
    const layoutCrop = buildLayoutCrop({ enteredAt: '2026-04-15' });

    const crop = resolveCrop({ ...layoutCrop, bedId: 'bed-1' }, plant);

    expect(crop?.enteredAt).toBe('2026-04-15');
  });

  it('copies holeId and seedLotId when present', () => {
    const layoutCrop = buildLayoutCrop({
      holeId: '00000000-0000-4000-8000-000000000123',
      seedLotId: '00000000-0000-4000-8000-000000000456'
    });

    const crop = resolveCrop({ ...layoutCrop, bedId: 'bed-1' }, plant);

    expect(crop?.holeId).toBe('00000000-0000-4000-8000-000000000123');
    expect(crop?.seedLotId).toBe('00000000-0000-4000-8000-000000000456');
  });

  it('returns null for a layout crop without position', () => {
    const { id, plantId, growthStatus, version, enteredAt } = buildLayoutCrop();

    const crop = resolveCrop(
      { id, plantId, growthStatus, version, enteredAt, bedId: 'bed-1' },
      plant
    );

    expect(crop).toBeNull();
  });

  it('never places a crop without position at the bed origin', () => {
    const source = omitKeys({ ...buildLayoutCrop(), bedId: 'bed-1' }, [
      'position'
    ]);

    expect(resolveCrop(source, plant)?.position).not.toEqual({ x: 0, y: 0 });
  });

  it.each(['harvested', 'dead'] as const)(
    'keeps the final growth status %s',
    (growthStatus) => {
      const crop = resolveCrop(
        { ...buildLayoutCrop({ growthStatus }), bedId: 'bed-1' },
        plant
      );

      expect(crop?.growthStatus).toBe(growthStatus);
    }
  );

  it('shows a growth status outside the contract as unknown', () => {
    const layoutCrop = Object.assign(buildLayoutCrop(), {
      growthStatus: 'withered'
    });

    const crop = resolveCrop({ ...layoutCrop, bedId: 'bed-1' }, plant);

    expect(crop?.growthStatus).toBe('unknown');
  });
});

describe('resolveUnplacedCrop', () => {
  it('resolves an unplaced crop without position', () => {
    const plant: PlantLayoutInfo = {
      id: 'plant-tomato',
      identity: {
        name: { primary: 'Tomate' },
        family: { id: 'fam-solanaceae', name: 'Solanáceas', slug: 'solanaceae' }
      },
      traits: { spacingCm: { min: 40 } }
    };
    const source = omitKeys(
      {
        ...buildLayoutCrop({
          id: 'crop-1',
          plantId: 'plant-tomato',
          version: 3,
          enteredAt: '2026-04-15',
          holeId: 'hole-1',
          seedLotId: 'lot-1'
        }),
        bedId: 'bed-1'
      },
      ['position']
    );

    const crop = resolveUnplacedCrop(source, plant);

    expect(crop).toEqual(
      expect.objectContaining({
        id: 'crop-1',
        bedId: 'bed-1',
        plantId: 'plant-tomato',
        commonName: 'Tomate',
        growthStatus: 'growing',
        version: 3,
        enteredAt: '2026-04-15',
        holeId: 'hole-1',
        seedLotId: 'lot-1'
      })
    );
    expect(crop).not.toHaveProperty('position');
    expect(crop.vitalRadius).toBeGreaterThan(0);
  });
});

describe('resolveFamilyId', () => {
  it('reads the id of a family reference in any form', () => {
    expect(resolveFamilyId('fam-1')).toBe('fam-1');
    expect(
      resolveFamilyId({ id: 'fam-2', name: 'Solanáceas', slug: 'solanaceae' })
    ).toBe('fam-2');
    expect(resolveFamilyId(undefined)).toBeUndefined();
  });
});
