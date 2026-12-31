import { describe, expect, it, vi } from 'vitest';

import {
  originFields,
  type OriginEdit
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/originEdit';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import {
  ORIGIN_NOTICES,
  ORIGIN_TEXTS
} from '../../../../../test-utils/cropOriginField';
import {
  DAY,
  PLANTED,
  savedCrop
} from '../../../../../test-utils/seedlingForm';

const TOMORROW = '2026-12-26';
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
