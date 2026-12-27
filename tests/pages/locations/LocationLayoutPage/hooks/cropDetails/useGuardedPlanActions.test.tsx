import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PLAN_ACTIONS,
  type PlanCommands
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planActions';
import { useGuardedPlanActions } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useGuardedPlanActions';
import { useUnappliedDetails } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useUnappliedDetails';

const DAY = '2026-12-04';
const RETIRE = { kind: PLAN_ACTIONS.retire } as const;
const retiredWith = vi.fn();
const onApplyFailed = vi.fn();

function setUp({ isTouched = true, isValid = true } = {}) {
  const { result } = renderHook(() => {
    const unapplied = useUnappliedDetails();
    const [draftDay, setDraftDay] = useState<string | null>(null);
    const [touchedDay, setTouchedDay] = useState(isTouched ? DAY : null);
    const guarded = useGuardedPlanActions({
      unapplied,
      form: {
        hasUnapplied: touchedDay !== null,
        apply: () => {
          if (!isValid) return false;
          setDraftDay(touchedDay);
          setTouchedDay(null);
          return true;
        },
        discard: () => setTouchedDay(null)
      },
      commands: {
        retire: () => retiredWith(draftDay)
      } as unknown as PlanCommands,
      onApplyFailed
    });
    return { guarded, touchedDay };
  });
  return {
    result,
    retire: () => act(() => result.current.guarded.request(RETIRE)),
    answer: (choice: 'apply' | 'discard' | 'cancel') =>
      act(() => result.current.guarded[choice]())
  };
}

describe('useGuardedPlanActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('runs the action at once without unapplied data', () => {
    const { result, retire } = setUp({ isTouched: false });

    retire();

    expect(retiredWith).toHaveBeenCalledTimes(1);
    expect(result.current.guarded.isAsking).toBe(false);
  });

  it('asks and does nothing until there is an answer', () => {
    const { result, retire } = setUp();

    retire();

    expect(result.current.guarded.isAsking).toBe(true);
    expect(retiredWith).not.toHaveBeenCalled();
  });

  it('runs the action once with the draft that has the applied data', () => {
    const { result, retire, answer } = setUp();
    retire();

    answer('apply');

    expect(retiredWith.mock.calls).toEqual([[DAY]]);
    expect(result.current.guarded.isAsking).toBe(false);
    expect(onApplyFailed).not.toHaveBeenCalled();
  });

  it('cancels the action when the data are not valid', () => {
    const { result, retire, answer } = setUp({ isValid: false });
    retire();

    answer('apply');

    expect(retiredWith).not.toHaveBeenCalled();
    expect(onApplyFailed).toHaveBeenCalledTimes(1);
    expect(result.current.guarded.isAsking).toBe(false);
    expect(result.current.touchedDay).toBe(DAY);
  });

  it('runs the action with the previous draft after discarding', () => {
    const { result, retire, answer } = setUp();
    retire();

    answer('discard');

    expect(retiredWith.mock.calls).toEqual([[null]]);
    expect(result.current.touchedDay).toBeNull();
  });

  it('forgets the action and keeps the data when it is closed', () => {
    const { result, retire, answer } = setUp();
    retire();

    answer('cancel');

    expect(retiredWith).not.toHaveBeenCalled();
    expect(result.current.guarded.isAsking).toBe(false);
    expect(result.current.touchedDay).toBe(DAY);
  });
});
