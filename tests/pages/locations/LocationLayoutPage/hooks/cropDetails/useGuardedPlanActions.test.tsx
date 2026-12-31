import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PLAN_ACTIONS,
  type PlanAction,
  type PlanCommands
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planActions';
import { useGuardedPlanActions } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useGuardedPlanActions';
import { useUnappliedDetails } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useUnappliedDetails';

const DAY = '2026-12-04';
const RETIRE = { kind: PLAN_ACTIONS.retire } as const;
const UNDO = { kind: PLAN_ACTIONS.undo } as const;
const DUPLICATE = { kind: PLAN_ACTIONS.duplicate } as const;
const retiredWith = vi.fn();
const onApplyFailed = vi.fn();

const undoneWith = vi.fn();
const duplicatedWith = vi.fn();

function setUp({ isTouched = true, isValid = true, isRecorded = true } = {}) {
  const { result } = renderHook(() => {
    const unapplied = useUnappliedDetails();
    const [draftDay, setDraftDay] = useState<string | null>(null);
    const [touchedDay, setTouchedDay] = useState(isTouched ? DAY : null);
    const request = useGuardedPlanActions({
      unapplied,
      form: {
        hasUnapplied: touchedDay !== null,
        correctedCropIds: new Set(isRecorded ? ['tomato'] : []),
        apply: () => {
          if (!isValid) return false;
          if (isRecorded) setDraftDay(touchedDay);
          setTouchedDay(null);
          return true;
        },
        discard: () => setTouchedDay(null)
      },
      commands: {
        retire: () => retiredWith(draftDay),
        undo: () => undoneWith(draftDay),
        duplicate: () => duplicatedWith(draftDay)
      } as unknown as PlanCommands,
      onApplyFailed
    });
    return { request, touchedDay };
  });
  return {
    result,
    request: (...actions: readonly PlanAction[]) =>
      act(() => actions.forEach((action) => result.current.request(action)))
  };
}

describe('useGuardedPlanActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs the action at once without unapplied data', () => {
    const { request } = setUp({ isTouched: false });

    request(RETIRE);

    expect(retiredWith.mock.calls).toEqual([[null]]);
  });

  it('runs the action once with the draft that has the applied data', () => {
    const { result, request } = setUp();

    request(RETIRE);

    expect(retiredWith.mock.calls).toEqual([[DAY]]);
    expect(result.current.touchedDay).toBeNull();
    expect(onApplyFailed).not.toHaveBeenCalled();
  });

  it('runs in order every action asked at the same time', () => {
    const { request } = setUp();

    request(DUPLICATE, RETIRE);

    expect(duplicatedWith.mock.calls).toEqual([[DAY]]);
    expect(retiredWith.mock.calls).toEqual([[DAY]]);
    expect(duplicatedWith.mock.invocationCallOrder[0]).toBeLessThan(
      retiredWith.mock.invocationCallOrder[0]
    );
  });

  it('cancels the action when the data are not valid', () => {
    const { result, request } = setUp({ isValid: false });

    request(RETIRE);

    expect(retiredWith).not.toHaveBeenCalled();
    expect(onApplyFailed).toHaveBeenCalledTimes(1);
    expect(result.current.touchedDay).toBe(DAY);
  });

  it('undoes the data that has just been applied', () => {
    const { request } = setUp();

    request(UNDO);

    expect(undoneWith.mock.calls).toEqual([[DAY]]);
  });

  it('does not undo an earlier step when the data records nothing', () => {
    const { result, request } = setUp({ isRecorded: false });

    request(UNDO);

    expect(undoneWith).not.toHaveBeenCalled();
    expect(result.current.touchedDay).toBeNull();
  });

  it('takes the data that is not valid away when undoing', () => {
    const { result, request } = setUp({ isValid: false });

    request(UNDO);

    expect(undoneWith).not.toHaveBeenCalled();
    expect(onApplyFailed).not.toHaveBeenCalled();
    expect(result.current.touchedDay).toBeNull();
  });
});
