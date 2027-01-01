import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  SAVE_PHASES,
  type SavePhase
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutLeaveGuard } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutLeaveGuard';

function isGuarding(phase: SavePhase, hasChanges: boolean): boolean {
  const { result } = renderHook(() =>
    useLayoutLeaveGuard({
      phase,
      hasChangesOfMode: hasChanges,
      hasPlanChanges: hasChanges,
      hasUnapplied: false
    })
  );
  return result.current.when;
}

describe('useLayoutLeaveGuard', () => {
  it.each([
    { phase: SAVE_PHASES.idle, hasChanges: false, expected: false },
    { phase: SAVE_PHASES.idle, hasChanges: true, expected: true },
    { phase: SAVE_PHASES.saving, hasChanges: false, expected: true },
    { phase: SAVE_PHASES.saving, hasChanges: true, expected: true },
    { phase: SAVE_PHASES.savedReloading, hasChanges: true, expected: false },
    {
      phase: SAVE_PHASES.savedAwaitingReload,
      hasChanges: true,
      expected: false
    },
    {
      phase: SAVE_PHASES.failedAwaitingReload,
      hasChanges: true,
      expected: true
    }
  ])(
    'guards the exit: $expected in phase $phase with changes: $hasChanges',
    ({ phase, hasChanges, expected }) => {
      expect(isGuarding(phase, hasChanges)).toBe(expected);
    }
  );
});
