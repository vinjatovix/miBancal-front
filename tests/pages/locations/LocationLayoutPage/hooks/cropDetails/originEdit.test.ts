import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { originFields } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/originEdit';
import type { OriginEdit } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/originEditTypes';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import {
  ORIGIN_NOTICES,
  ORIGIN_TEXTS
} from '../../../../../test-utils/cropOriginField';
import {
  DAY,
  FROM_SOL,
  LATER,
  PLANTED,
  savedCrop
} from '../../../../../test-utils/seedlingForm';

const NOW = new Date('2026-12-25T09:30:00Z');
const TOMORROW = '2026-12-26';
const PLANNED = { boughtSeedling: { plantedAt: TOMORROW } };
const CONFIRMED = { sownHere: true };
const { blockedFuture: FUTURE_BLOCK, blockedHole: HOLE_BLOCK } = ORIGIN_TEXTS;

function fieldsOf(
  crops: Parameters<typeof originFields>[0]['crops'],
  edit?: OriginEdit,
  sowingDay?: string
) {
  const onEdit = vi.fn();
  const fields = originFields({
    crops,
    edit,
    sowingDay,
    today: '2026-12-25',
    dayError: undefined,
    nurseryError: undefined,
    onEdit
  });
  return { ...fields, onEdit };
}

describe('originFields', () => {
  it('shows several values for a seed and a seedling', () => {
    const crops = [savedCrop('a', CONFIRMED), savedCrop('b', PLANTED)];

    expect(fieldsOf(crops)).toMatchObject({
      value: null,
      hint: 'Varios valores',
      showsSeedling: false,
      notices: {}
    });
  });

  it('shows no origin and no reason while no crop is loaded', () => {
    expect(fieldsOf([])).toMatchObject({ value: null, hint: undefined });
  });

  it.each([
    [CROP_ORIGINS.seed, CONFIRMED],
    [CROP_ORIGINS.boughtSeedling, PLANTED],
    [CROP_ORIGINS.other, {}]
  ])('empties the edit when it goes back to %s', (origin, saved) => {
    const { value, onEdit, onChange } = fieldsOf([savedCrop('a', saved)]);
    expect(value).toBe(origin);

    onChange(origin);

    expect(onEdit).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('forgets the data of the seedling when another origin is chosen', () => {
    const { onEdit, onChange } = fieldsOf([savedCrop('a')], {
      origin: CROP_ORIGINS.boughtSeedling,
      plantedAt: DAY
    });

    onChange(CROP_ORIGINS.seed);

    expect(onEdit).toHaveBeenCalledExactlyOnceWith({
      origin: CROP_ORIGINS.seed
    });
  });

  it('tells that a chosen seed is noted in the log', () => {
    const { value, notices } = fieldsOf([savedCrop('a')], {
      origin: CROP_ORIGINS.seed
    });

    expect(value).toBe(CROP_ORIGINS.seed);
    expect(notices).toEqual({ seed: [ORIGIN_NOTICES.logsSowing] });
  });

  it('tells in which bed the sowing of a transplanted crop is noted', () => {
    const crop = savedCrop('a', { firstTransplantAt: DAY });

    expect(fieldsOf([crop], { origin: CROP_ORIGINS.seed }).notices).toEqual({
      seed: [ORIGIN_NOTICES.logsInFirstBed]
    });
  });

  it('says nothing about the log when the saved seed is chosen again', () => {
    const crop = savedCrop('a', CONFIRMED, { sownHere: false });

    expect(fieldsOf([crop], { origin: CROP_ORIGINS.seed }).notices).toEqual({});
  });

  it.each([CROP_ORIGINS.other, CROP_ORIGINS.boughtSeedling])(
    'tells that the saved sowing leaves the log with the origin %s',
    (origin) => {
      const crop = savedCrop('a', CONFIRMED);

      expect(fieldsOf([crop], { origin }).notices).toEqual({
        [origin]: [ORIGIN_NOTICES.leavesLog]
      });
    }
  );

  it('does not tell that a sowing that was never saved leaves the log', () => {
    const crop = savedCrop('a', {}, CONFIRMED);

    expect(fieldsOf([crop], { origin: CROP_ORIGINS.other }).notices).toEqual(
      {}
    );
  });

  it('moves a saved seed to another origin when its day is in the future', () => {
    const crop = savedCrop('a', CONFIRMED);

    expect(fieldsOf([crop], undefined, TOMORROW)).toMatchObject({
      value: CROP_ORIGINS.other,
      optionBlocks: { seed: FUTURE_BLOCK },
      notices: { other: [ORIGIN_NOTICES.leavesLog] }
    });
    expect(fieldsOf([crop], undefined, DAY)).toMatchObject({
      value: CROP_ORIGINS.seed,
      optionBlocks: {},
      notices: {}
    });
  });

  it('warns under the new origin when only one of several crops leaves the log', () => {
    const crops = [savedCrop('a', CONFIRMED), savedCrop('b', PLANTED)];

    expect(fieldsOf(crops, undefined, TOMORROW)).toMatchObject({
      value: null,
      notices: { other: [ORIGIN_NOTICES.leavesLog] }
    });
  });

  it('warns under each origin that takes a saved sowing out of the log', () => {
    const crops = [
      savedCrop('a', CONFIRMED, { sownHere: false, ...PLANTED }),
      savedCrop('b', CONFIRMED, { sownHere: false })
    ];

    expect(fieldsOf(crops).notices).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.leavesLog],
      other: [ORIGIN_NOTICES.leavesLog]
    });
  });

  it('warns about the log and the lot under the chosen seedling', () => {
    const crop = savedCrop('a', { ...CONFIRMED, seedLotId: 'lot-1' });

    expect(
      fieldsOf([crop], { origin: CROP_ORIGINS.boughtSeedling }).notices
    ).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.leavesLog, ORIGIN_NOTICES.removesLot]
    });
  });

  it('shows the saved seed while nobody touches its future day', () => {
    const crop = savedCrop('a', CONFIRMED, { sownAt: TOMORROW });

    expect(fieldsOf([crop])).toMatchObject({
      value: CROP_ORIGINS.seed,
      optionBlocks: { seed: FUTURE_BLOCK },
      notices: {}
    });
  });

  it('blocks the seed when any crop has a future day', () => {
    const crops = [savedCrop('a'), savedCrop('b', { sownAt: TOMORROW })];

    expect(fieldsOf(crops).optionBlocks).toEqual({ seed: FUTURE_BLOCK });
  });

  it('blocks the seedling for a seed of a hole', () => {
    const { optionBlocks } = fieldsOf([savedCrop('a', { holeId: 'hole-1' })]);

    expect(optionBlocks).toEqual({
      boughtSeedling: HOLE_BLOCK
    });
  });
});

describe('originFields with the planting of a seedling', () => {
  const SEEDLING = CROP_ORIGINS.boughtSeedling;
  const OTHER = { origin: CROP_ORIGINS.other };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['', {}, ORIGIN_NOTICES.logsPlanting],
    [
      ' in the bed where it began',
      { firstTransplantAt: LATER },
      ORIGIN_NOTICES.logsPlantingInFirstBed
    ]
  ])('tells that a new seedling is noted in the log%s', (_, saved, notice) => {
    const edit = { origin: SEEDLING, plantedAt: DAY };

    expect(fieldsOf([savedCrop('a', saved)], edit).notices).toEqual({
      boughtSeedling: [notice]
    });
  });

  it.each<[string, OriginEdit]>([
    ['day', { plantedAt: LATER }],
    ['estimate', { sownAtEstimated: true }],
    ['nursery', { nursery: 'Vivero Luna' }]
  ])('tells that a corrected %s is noted in the log', (_, edit) => {
    expect(fieldsOf([savedCrop('a', FROM_SOL)], edit).notices).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.logsPlanting]
    });
  });

  it('says nothing about the log while nobody touches the seedling', () => {
    expect(fieldsOf([savedCrop('a', FROM_SOL)]).notices).toEqual({});
  });

  it('says nothing about the log when the saved data is written again', () => {
    const crop = savedCrop('a', FROM_SOL, PLANTED);

    expect(fieldsOf([crop], { nursery: 'Vivero Sol' }).notices).toEqual({});
  });

  it('says nothing about the log for a new seedling without a day', () => {
    const edit = { origin: SEEDLING };

    expect(fieldsOf([savedCrop('a')], edit).notices).toEqual({});
  });

  it.each<[string, Parameters<typeof savedCrop>[1], OriginEdit]>([
    ['is new', {}, { origin: SEEDLING, plantedAt: TOMORROW }],
    ['is put off again', PLANNED, { plantedAt: '2026-12-30' }],
    ['gets its nursery', PLANNED, { nursery: 'Vivero Luna' }]
  ])(
    'tells that a planned seedling waits to be confirmed when it %s',
    (_, saved, edit) => {
      expect(fieldsOf([savedCrop('a', saved)], edit).notices).toEqual({
        boughtSeedling: [ORIGIN_NOTICES.waitsPlanting]
      });
    }
  );

  it('says nothing about a planned seedling that nobody touches', () => {
    expect(fieldsOf([savedCrop('a', PLANNED)]).notices).toEqual({});
  });

  it('tells that a planting put off leaves the log and waits to be confirmed', () => {
    const edit = { plantedAt: TOMORROW };

    expect(fieldsOf([savedCrop('a', PLANTED)], edit).notices).toEqual({
      boughtSeedling: [
        ORIGIN_NOTICES.leavesPlantingLog,
        ORIGIN_NOTICES.waitsPlanting
      ]
    });
  });

  it('tells that the planting leaves the log when the other origin is chosen', () => {
    expect(fieldsOf([savedCrop('a', PLANTED)], OTHER).notices).toEqual({
      other: [ORIGIN_NOTICES.leavesPlantingLog]
    });
  });

  it('tells that the planting leaves the log when it becomes a seed', () => {
    const edit = { origin: CROP_ORIGINS.seed };

    expect(fieldsOf([savedCrop('a', PLANTED)], edit).notices).toEqual({
      seed: [ORIGIN_NOTICES.leavesPlantingLog, ORIGIN_NOTICES.logsSowing]
    });
  });

  it('does not tell that an erased day takes the planting out of the log', () => {
    const crop = savedCrop('a', PLANTED);

    expect(fieldsOf([crop], { plantedAt: '' }).notices).toEqual({});
  });

  it('says nothing when a planned seedling gets the other origin', () => {
    expect(fieldsOf([savedCrop('a', PLANNED)], OTHER).notices).toEqual({});
  });

  it('warns about the sowing and the planting that leave the log together', () => {
    const crops = [savedCrop('a', CONFIRMED), savedCrop('b', PLANTED)];

    expect(fieldsOf(crops, OTHER).notices).toEqual({
      other: [ORIGIN_NOTICES.leavesLog, ORIGIN_NOTICES.leavesPlantingLog]
    });
  });
});
