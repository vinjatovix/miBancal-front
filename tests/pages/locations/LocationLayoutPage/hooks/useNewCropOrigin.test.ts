import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useNewCropOrigin,
  type UseNewCropOriginParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useNewCropOrigin';
import {
  CROP_ORIGINS,
  type CropOrigin
} from '../../../../../src/shared/utils/cropOrigin';
import type { BedType } from '../../../../../src/types/Bed/Bed';
import {
  ORIGIN_NOTICES,
  ORIGIN_TEXTS
} from '../../../../test-utils/cropOriginField';

const TODAY = '2026-12-25';
const TOMORROW = '2026-12-26';
const YESTERDAY = '2026-12-24';
const SEEDBED = { bedType: 'seedbed' } as const;
const GROUND = { bedType: 'in_ground' } as const;
const { blockedFuture: FUTURE_REASON, seedlingInHole: SEEDBED_REASON } =
  ORIGIN_TEXTS;
const BY_BED =
  'Si no eliges: «Semilla» en los semilleros y «Otro» en los demás bancales';
const LOG_NOTICE = { seed: [ORIGIN_NOTICES.logsSowing] };

function dayOf(sowingDay: string): UseNewCropOriginParams['day'] {
  return { sowingDay, today: TODAY };
}

function renderOrigin(initial: Partial<UseNewCropOriginParams> = {}) {
  const initialProps: UseNewCropOriginParams = {
    plant: { id: 'plant-1', name: 'Tomate' },
    activeBed: null,
    day: dayOf(TODAY),
    ...initial
  };
  const { result, rerender } = renderHook(useNewCropOrigin, { initialProps });
  let props = initialProps;
  return {
    result,
    update: (changes: Partial<UseNewCropOriginParams>) => {
      props = { ...props, ...changes };
      rerender(props);
    }
  };
}

type Origin = ReturnType<typeof renderOrigin>['result'];

const choose = (result: Origin, origin: CropOrigin) =>
  act(() => result.current.control.onChange(origin));
const plantOn = (result: Origin, day: string) =>
  act(() => result.current.control.plantedDay.onChange(day));

const writeNursery = (result: Origin, name: string) =>
  act(() => result.current.control.nursery.onChange(name));

function renderSeedling() {
  const view = renderOrigin({ activeBed: GROUND });
  choose(view.result, CROP_ORIGINS.boughtSeedling);
  plantOn(view.result, TODAY);
  return view;
}

describe('useNewCropOrigin', () => {
  it.each([
    [SEEDBED, CROP_ORIGINS.seed, LOG_NOTICE],
    [GROUND, CROP_ORIGINS.other, {}]
  ])(
    'proposes an origin for the active bed %o',
    (activeBed, value, notices) => {
      const { result } = renderOrigin({ activeBed });

      expect(result.current.control).toMatchObject({
        value,
        notices,
        hint: undefined,
        showsSeedling: false
      });
    }
  );

  it('marks nothing without an active bed and proposes one for each stroke', () => {
    const { result } = renderOrigin();

    expect(result.current.control).toMatchObject({ value: null, hint: BY_BED });
    expect(result.current.stroke.originFor('seedbed')).toBe(CROP_ORIGINS.seed);
    expect(result.current.stroke.originFor()).toBe(CROP_ORIGINS.other);
  });

  it('keeps the choice in another bed', () => {
    const { result, update } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.seed);

    update({ activeBed: null });

    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.seed,
      hint: undefined
    });
    expect(result.current.stroke.originFor('in_ground')).toBe(
      CROP_ORIGINS.seed
    );
  });

  it('shows the other origin with the reason while the sowing day is to come', () => {
    const { result, update } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.seed);

    update({ day: dayOf(TOMORROW) });
    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.other,
      optionBlocks: { seed: FUTURE_REASON },
      notices: {}
    });
    expect(result.current.stroke.originFor('in_ground')).toBe(
      CROP_ORIGINS.other
    );

    update({ day: dayOf(TODAY) });
    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.seed,
      notices: LOG_NOTICE
    });
    expect(result.current.control.optionBlocks.seed).toBeUndefined();
  });

  it('shows the other origin without an active bed while the sowing day is to come', () => {
    const { result } = renderOrigin({ day: dayOf(TOMORROW) });

    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.other,
      hint: undefined,
      optionBlocks: { seed: FUTURE_REASON }
    });
  });

  it('gives the reason that keeps the active bed from receiving crops', () => {
    const { result, update } = renderOrigin({ activeBed: GROUND });
    expect(result.current.blockReason).toBeUndefined();

    choose(result, CROP_ORIGINS.boughtSeedling);
    expect(result.current.blockReason).toBe('Elige el día en que se plantó');

    update({ activeBed: SEEDBED });
    expect(result.current.blockReason).toBe(SEEDBED_REASON);
  });

  it('needs the planting day of a bought seedling, not before its sowing', () => {
    const { result } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.boughtSeedling);
    const required = 'Elige el día en que se plantó';
    expect(result.current.control.showsSeedling).toBe(true);
    expect(result.current.control.plantedDay.error?.message).toBe(required);
    expect(result.current.stroke.blockReasonFor('in_ground')).toBe(required);

    plantOn(result, YESTERDAY);
    const tooEarly =
      'Tomate: el día en que se plantó no puede ser anterior a la siembra, el 25 de diciembre';
    expect(result.current.control.plantedDay.error?.message).toBe(tooEarly);
    expect(result.current.stroke.blockReasonFor('in_ground')).toBe(tooEarly);

    plantOn(result, TODAY);
    expect(result.current.control.plantedDay.error).toBeUndefined();
    expect(result.current.stroke.blockReasonFor('in_ground')).toBeUndefined();
  });

  it('gives the data of a bought seedling, estimated or not', () => {
    const { result } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.boughtSeedling);
    plantOn(result, TODAY);
    expect(result.current.stroke.boughtSeedling).toEqual({ plantedAt: TODAY });

    act(() => result.current.control.estimated.onChange(true));

    expect(result.current.stroke.boughtSeedling).toEqual({
      plantedAt: TODAY,
      sownAtEstimated: true
    });
  });

  it.each<[BedType, string | undefined]>([
    ['seedbed', SEEDBED_REASON],
    ['in_ground', undefined]
  ])(
    'tells whether a bought seedling fits in a bed %s',
    (bedType, expected) => {
      const { result } = renderOrigin();
      choose(result, CROP_ORIGINS.boughtSeedling);
      plantOn(result, TODAY);

      expect(result.current.stroke.blockReasonFor(bedType)).toBe(expected);
    }
  );

  it('keeps a bought seedling chosen but blocked in an active seedbed', () => {
    const { result, update } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.boughtSeedling);

    update({ activeBed: SEEDBED });

    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.boughtSeedling,
      optionBlocks: { boughtSeedling: ORIGIN_TEXTS.blockedHole }
    });
  });

  it('forgets the choice with another plant and keeps it after releasing the same', () => {
    const plant = { id: 'plant-1', name: 'Tomate' };
    const { result, update } = renderOrigin({ activeBed: GROUND, plant });
    choose(result, CROP_ORIGINS.boughtSeedling);
    plantOn(result, TODAY);

    update({ plant: null });
    update({ plant });
    expect(result.current.stroke.boughtSeedling).toEqual({ plantedAt: TODAY });

    update({ plant: { id: 'plant-2', name: 'Pimiento' } });
    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.other,
      plantedDay: { value: '' }
    });
  });

  it('forgets the choice when it is reset', () => {
    const { result } = renderOrigin({ activeBed: GROUND });
    choose(result, CROP_ORIGINS.seed);

    act(() => result.current.reset());

    expect(result.current.control.value).toBe(CROP_ORIGINS.other);
  });
});

describe('useNewCropOrigin with a nursery', () => {
  const TOO_LONG = 'x'.repeat(101);

  it('gives the written name without the spaces around it', () => {
    const { result } = renderSeedling();
    writeNursery(result, '  Vivero Sol ');

    expect(result.current.control.nursery.value).toBe('  Vivero Sol ');
    expect(result.current.stroke.boughtSeedling).toEqual({
      plantedAt: TODAY,
      nursery: 'Vivero Sol'
    });
  });

  it('gives no nursery for a blank name', () => {
    const { result } = renderSeedling();
    writeNursery(result, '   ');

    expect(result.current.stroke.boughtSeedling).toStrictEqual({
      plantedAt: TODAY
    });
  });

  it('keeps the name with another plant, which has its own origin', () => {
    const { result, update } = renderSeedling();
    writeNursery(result, 'Vivero Sol');

    update({ plant: { id: 'plant-2', name: 'Pimiento' } });

    expect(result.current.control).toMatchObject({
      value: CROP_ORIGINS.other,
      nursery: { value: 'Vivero Sol' }
    });
    expect(result.current.stroke.boughtSeedling).toBeNull();
  });

  it('forgets the name when it is reset', () => {
    const { result } = renderSeedling();
    writeNursery(result, 'Vivero Sol');

    act(() => result.current.reset());

    expect(result.current.control.nursery.value).toBe('');
  });

  it('blocks a name that is too long only for a bought seedling', () => {
    const { result } = renderSeedling();
    writeNursery(result, ` ${'x'.repeat(100)} `);
    expect(result.current.blockReason).toBeUndefined();

    writeNursery(result, TOO_LONG);
    const reason = 'El vivero admite 100 caracteres como máximo';
    expect(result.current.blockReason).toBe(reason);
    expect(result.current.stroke.blockReasonFor('in_ground')).toBe(reason);
    expect(result.current.control.nursery.error).toEqual({
      message: reason,
      takesFocus: false
    });

    choose(result, CROP_ORIGINS.other);

    expect(result.current.blockReason).toBeUndefined();
    expect(result.current.control.nursery.error).toBeUndefined();
  });
});

describe('useNewCropOrigin with the log', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-25T09:30:00Z')
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tells that a seedling planted on a day that has come is noted', () => {
    const { result } = renderSeedling();

    expect(result.current.control.notices).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.logsPlanting]
    });
  });

  it('tells that a planting planned for a day to come waits to be confirmed', () => {
    const { result } = renderSeedling();
    plantOn(result, TOMORROW);

    expect(result.current.control.notices).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.waitsPlanting]
    });
  });

  it('says nothing about the log with a planting day that is empty', () => {
    const { result } = renderSeedling();
    plantOn(result, '');

    expect(result.current.control.notices).toEqual({});
  });
});
