import { describe, expect, it } from 'vitest';

import {
  detailedCropsOf,
  serverCropDetails
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import type { NewCrop } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../../fixtures/omitKeys';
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
    ).toMatchObject({
      sownAt: '2026-10-01',
      firstTransplantAt: '2026-11-01',
      lastTransplantAt: '2026-12-01',
      boughtSeedling: { plantedAt: '2026-10-20' },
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
    ).toMatchObject({
      sownAt: '2026-10-01',
      firstTransplantAt: null,
      lastTransplantAt: null,
      boughtSeedling: null,
      germinatedAt: null
    });
  });

  it('reads the seed lot, the variety and the notes', () => {
    const texts = {
      seedLotId: 'lot-1',
      variety: 'Rosa de Barbastro',
      notes: 'Junto al muro'
    };

    expect(serverCropDetails(buildPlantInstance(texts))).toMatchObject(texts);
  });

  it('reads the estimated sowing day of a seedling and the hole of a seed', () => {
    const boughtSeedling = {
      plantedAt: '2026-11-20',
      sownAtEstimated: true
    } as const;

    expect(
      serverCropDetails(buildPlantInstance({ boughtSeedling }))
    ).toMatchObject({ boughtSeedling, holeId: null });
    expect(
      serverCropDetails(buildPlantInstance({ holeId: 'hole-1' }))
    ).toMatchObject({ boughtSeedling: null, holeId: 'hole-1' });
  });

  it('reads when a received crop arrived, and nothing for the rest', () => {
    const arrival = { arrivedAt: '2026-05-12', sownAtEstimated: true } as const;

    expect(serverCropDetails(buildPlantInstance({ arrival })).arrival).toEqual(
      arrival
    );
    expect(serverCropDetails(buildPlantInstance()).arrival).toBeNull();
  });

  it.each([
    ['confirmed', { sownHere: true }, true],
    ['not confirmed', {}, false]
  ] as const)('reads the sowing of a %s crop', (_, confirmation, sownHere) => {
    expect(serverCropDetails(buildPlantInstance(confirmation)).sownHere).toBe(
      sownHere
    );
  });

  it('has no seed lot, variety nor notes when the server sends none', () => {
    expect(
      serverCropDetails(
        omitKeys(buildPlantInstance(), ['seedLotId', 'variety', 'notes'])
      )
    ).toMatchObject({ seedLotId: null, variety: null, notes: null });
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
        details: buildCropDetails({ version: 4, sownAt: CORRECTED_SOWING_DAY }),
        saved: buildCropDetails({ version: 4 })
      }
    ]);
  });

  it('puts the corrected texts and an erased one on the loaded data', () => {
    const correction = buildCropCorrection({
      base: { seedLotId: 'lot-1', variety: null, notes: 'Vieja' },
      changes: { seedLotId: 'lot-2', variety: 'Raf', notes: null }
    });
    const loaded = buildCropDetails({ seedLotId: 'lot-1', notes: 'Vieja' });

    const [{ details }] = detailedCropsOf(
      [buildCropPlacementItem({ id: 'crop-1' })],
      NO_NEW_CROPS,
      new Map([['crop-1', loaded]]),
      new Map([['crop-1', correction]])
    );

    expect(details).toEqual({
      ...loaded,
      seedLotId: 'lot-2',
      variety: 'Raf',
      notes: null
    });
  });

  it.each([
    ['drops the estimate', { sownAt: CORRECTED_SOWING_DAY }, undefined],
    ['keeps the estimate', { variety: 'Raf' }, true]
  ] as const)(
    '%s of a received crop after correcting %o',
    (_, changes, sownAtEstimated) => {
      const arrival = {
        arrivedAt: '2026-12-26',
        sownAtEstimated: true
      } as const;

      const [{ details, saved }] = detailedCropsOf(
        [buildCropPlacementItem({ id: 'crop-1' })],
        NO_NEW_CROPS,
        new Map([['crop-1', buildCropDetails({ arrival })]]),
        new Map([['crop-1', buildCropCorrection({ changes })]])
      );

      expect(details.arrival?.arrivedAt).toBe(arrival.arrivedAt);
      expect(details.arrival?.sownAtEstimated).toBe(sownAtEstimated);
      expect(saved?.arrival).toEqual(arrival);
    }
  );

  it('takes the seed lot and the texts of a new crop from the draft', () => {
    const texts = { seedLotId: 'lot-1', variety: 'Raf', notes: 'Nota' };
    const full = buildNewCrop({ id: 'full', ...texts });
    const bare = buildNewCrop({ id: 'bare' });
    const crops = [full, bare];

    const detailed = detailedCropsOf(crops, crops, new Map(), new Map());

    expect(detailed[0].details).toMatchObject(texts);
    expect(detailed[1].details).toMatchObject({
      seedLotId: null,
      variety: null,
      notes: null
    });
  });

  it('takes the seedling and the hole of a new crop from the draft', () => {
    const boughtSeedling = { plantedAt: '2026-12-20' };
    const seedling = buildNewCrop({ id: 'seedling', boughtSeedling });
    const seed = buildNewCrop({ id: 'seed', holeId: 'hole-1' });
    const crops = [seedling, seed];

    const detailed = detailedCropsOf(crops, crops, new Map(), new Map());

    expect(detailed[0].details).toMatchObject({ boughtSeedling, holeId: null });
    expect(detailed[1].details).toMatchObject({
      boughtSeedling: null,
      holeId: 'hole-1'
    });
  });

  it('takes the confirmed sowing of a new crop from the draft', () => {
    const crops = [
      buildNewCrop({ id: 'confirmed', sownHere: true }),
      buildNewCrop({ id: 'unconfirmed' })
    ];

    const detailed = detailedCropsOf(crops, crops, new Map(), new Map());

    expect(detailed.map(({ details }) => details.sownHere)).toEqual([
      true,
      false
    ]);
  });

  it('takes the data of a new crop from the draft', () => {
    const crop = buildNewCrop({ id: 'new-1', sownAt: '2026-12-20' });

    const [detailed] = detailedCropsOf([crop], [crop], new Map(), new Map());

    expect(detailed.details).toMatchObject({
      sownAt: '2026-12-20',
      firstTransplantAt: null,
      arrival: null,
      boughtSeedling: null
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
