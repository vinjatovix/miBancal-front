import { describe, expect, it } from 'vitest';

import {
  detailedCropsOf,
  serverCropDetails
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import type { NewCrop } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY
} from '../../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildNewCrop,
  buildPlantInstance
} from '../../../../../fixtures/plantInstances/buildPlantInstance';

const NO_NEW_CROPS: readonly NewCrop[] = [];

describe('serverCropDetails', () => {
  it('reads the dates that limit the sowing day', () => {
    const move = { fromBedId: 'bed-1', toBedId: 'bed-2' };

    expect(
      serverCropDetails(
        buildPlantInstance({
          sownAt: '2026-10-01',
          boughtSeedling: { plantedAt: '2026-10-20' },
          germinatedAt: '2026-10-10',
          transplantedAt: '2026-12-01',
          transplants: [
            { ...move, transplantedAt: '2026-11-01' },
            { ...move, transplantedAt: '2026-12-01' }
          ],
          version: 6
        })
      )
    ).toEqual({
      sownAt: '2026-10-01',
      firstTransplantAt: '2026-11-01',
      lastTransplantAt: '2026-12-01',
      plantedAt: '2026-10-20',
      germinatedAt: '2026-10-10',
      version: 6
    });
  });

  it('takes the only known transplant as the first one', () => {
    expect(
      serverCropDetails(buildPlantInstance({ transplantedAt: '2026-12-01' }))
    ).toMatchObject({
      firstTransplantAt: '2026-12-01',
      lastTransplantAt: '2026-12-01'
    });
  });

  it('has no limits for a crop that was only sown', () => {
    expect(
      serverCropDetails(buildPlantInstance({ sownAt: '2026-10-01' }))
    ).toEqual(buildCropDetails({ sownAt: '2026-10-01' }));
  });
});

describe('detailedCropsOf', () => {
  it('puts the pending correction on the loaded data', () => {
    const crop = buildCropPlacementItem({ id: 'crop-1' });

    expect(
      detailedCropsOf(
        [crop],
        NO_NEW_CROPS,
        new Map([['crop-1', buildCropDetails({ version: 4 })]]),
        new Map([['crop-1', buildCropCorrection()]])
      )
    ).toEqual([
      {
        crop,
        details: buildCropDetails({ version: 4, sownAt: CORRECTED_SOWING_DAY })
      }
    ]);
  });

  it('takes the data of a new crop from the draft', () => {
    const crop = buildNewCrop({ id: 'new-1', sownAt: '2026-12-20' });

    const [detailed] = detailedCropsOf([crop], [crop], new Map(), new Map());

    expect(detailed.details).toMatchObject({
      sownAt: '2026-12-20',
      firstTransplantAt: null,
      plantedAt: null
    });
  });

  it('has no version that limits a new crop once it is saved', () => {
    const crop = buildNewCrop({ id: 'new-1', version: 0 });

    const [{ details }] = detailedCropsOf([crop], [crop], new Map(), new Map());

    expect(details.version).toBeGreaterThan(Number.MAX_SAFE_INTEGER);
  });

  it('leaves out a saved crop without loaded data', () => {
    expect(
      detailedCropsOf(
        [buildCropPlacementItem({ id: 'crop-1' })],
        NO_NEW_CROPS,
        new Map(),
        new Map()
      )
    ).toEqual([]);
  });
});
