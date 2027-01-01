import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SAVE_PHASES,
  type SavePhase
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutPlanNotice } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlanNotice';

const IN_PROGRESS = 'Guardando… Puedes mirar el plano, pero no cambiarlo';
const SLOW = 'Está tardando por la conexión. No cierres la página';
const SAVED_OUTDATED = 'Guardado, pero no hemos podido actualizar el plano';
const PENDING_OUTDATED =
  'No hemos podido actualizar el plano. Tus cambios siguen aquí';
const OUTDATED = 'No hemos podido actualizar el plano';
const STRIP_MS = 400;
const SLOW_MS = 10_000;
const retry = vi.fn();

interface Situation {
  readonly phase: SavePhase;
  readonly hasPendingChanges?: boolean;
  readonly hasFailed?: boolean;
}

function renderNotice(initialProps: Situation) {
  return renderHook(
    ({ phase, hasPendingChanges = true, hasFailed = false }: Situation) =>
      useLayoutPlanNotice({
        phase,
        hasPendingChanges,
        reload: { hasFailed, retry }
      }),
    { initialProps }
  );
}

function wait(ms: number): void {
  act(() => vi.advanceTimersByTime(ms));
}

describe('useLayoutPlanNotice', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('tells that the plan is being saved after a moment', () => {
    const { result } = renderNotice({ phase: SAVE_PHASES.saving });

    wait(STRIP_MS - 1);
    expect(result.current).toBeNull();
    wait(1);
    expect(result.current).toEqual({ text: IN_PROGRESS });
  });

  it('blames the connection after ten seconds', () => {
    const { result } = renderNotice({ phase: SAVE_PHASES.saving });

    wait(SLOW_MS - 1);
    expect(result.current).toEqual({ text: IN_PROGRESS });
    wait(1);
    expect(result.current).toEqual({ text: SLOW });
  });

  it('keeps counting while the plan is read again', () => {
    const { result, rerender } = renderNotice({ phase: SAVE_PHASES.saving });
    wait(SLOW_MS - 1);

    rerender({ phase: SAVE_PHASES.savedReloading });
    expect(result.current).toEqual({ text: IN_PROGRESS });
    wait(1);

    expect(result.current).toEqual({ text: SLOW });
  });

  it('disappears when the save ends', () => {
    const { result, rerender } = renderNotice({ phase: SAVE_PHASES.saving });
    wait(SLOW_MS);

    rerender({ phase: SAVE_PHASES.idle });

    expect(result.current).toBeNull();
  });

  it.each([
    [{ phase: SAVE_PHASES.savedAwaitingReload }, SAVED_OUTDATED],
    [{ phase: SAVE_PHASES.failedAwaitingReload }, PENDING_OUTDATED],
    [
      { phase: SAVE_PHASES.failedAwaitingReload, hasPendingChanges: false },
      OUTDATED
    ],
    [{ phase: SAVE_PHASES.idle, hasFailed: true }, PENDING_OUTDATED]
  ])('offers to try again in %o', (situation, text) => {
    const { result } = renderNotice(situation);

    expect(result.current).toEqual({ text, onRetry: retry });
  });
});
