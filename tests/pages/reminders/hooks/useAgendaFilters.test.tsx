import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  useAgendaFilters,
  type BedCheck
} from '../../../../src/pages/reminders/hooks/useAgendaFilters';
import { createReminderHookHarness } from '../reminderHookHarness';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const OTHER_BED_ID = '4fa85f64-5717-4562-b3fc-2c963f66afa7';
const READY: BedCheck = { status: 'ready', ids: [BED_ID] };

function renderFilters(route: string, bedCheck: BedCheck = READY) {
  const harness = createReminderHookHarness(route);
  const rendered = renderHook(
    ({ check }: { check: BedCheck }) => useAgendaFilters(check),
    { wrapper: harness.wrapper, initialProps: { check: bedCheck } }
  );
  return { ...rendered, probe: harness.probe };
}

describe('useAgendaFilters', () => {
  it('reads the filters from the URL', () => {
    const { result } = renderFilters(
      `/reminders?status=completed&type=watering&bed=${BED_ID}`
    );

    expect(result.current.filters).toEqual({
      status: 'completed',
      type: 'watering',
      bedId: BED_ID
    });
    expect(result.current.query).toEqual(result.current.filters);
    expect(result.current.hasActiveFilters).toBe(true);
    expect(result.current.activeFilterCount).toBe(3);
  });

  it('uses the pending agenda without parameters', () => {
    const { result } = renderFilters('/reminders');

    expect(result.current.filters).toEqual({ status: 'pending' });
    expect(result.current.hasActiveFilters).toBe(false);
    expect(result.current.activeFilterCount).toBe(0);
  });

  it('removes invalid parameters without adding a history entry', async () => {
    const { result, probe } = renderFilters(
      '/reminders?status=archived&bed=no-es-uuid&type=pruning'
    );

    await waitFor(() => expect(probe.search).toBe('?type=pruning'));
    expect(probe.navigationType).toBe('REPLACE');
    expect(result.current.filters).toEqual({
      status: 'pending',
      type: 'pruning'
    });
  });

  it('writes new filters with a new history entry', async () => {
    const { result, probe } = renderFilters('/reminders');

    act(() => {
      result.current.setFilters({ status: 'all', type: 'harvest' });
    });

    await waitFor(() => expect(probe.search).toBe('?status=all&type=harvest'));
    expect(probe.navigationType).toBe('PUSH');
    expect(result.current.filters).toEqual({ status: 'all', type: 'harvest' });
  });

  it('clears every filter', async () => {
    const { result, probe } = renderFilters('/reminders?status=dismissed');

    act(() => {
      result.current.clearFilters();
    });

    await waitFor(() => expect(probe.search).toBe(''));
    expect(result.current.filters).toEqual({ status: 'pending' });
  });

  it('waits for the beds before requesting a bed filter', () => {
    const { result } = renderFilters(`/reminders?bed=${BED_ID}`, {
      status: 'loading'
    });

    expect(result.current.filters.bedId).toBe(BED_ID);
    expect(result.current.query).toBeUndefined();
  });

  it('requests a pending agenda while the beds load when there is no bed filter', () => {
    const { result } = renderFilters('/reminders', { status: 'loading' });

    expect(result.current.query).toEqual({ status: 'pending' });
  });

  it('drops a bed that is not among the active beds once they arrive', async () => {
    const { result, probe, rerender } = renderFilters(
      `/reminders?bed=${OTHER_BED_ID}&type=watering`,
      { status: 'loading' }
    );

    rerender({ check: READY });

    await waitFor(() => expect(probe.search).toBe('?type=watering'));
    expect(probe.navigationType).toBe('REPLACE');
    expect(result.current.query).toEqual({
      status: 'pending',
      type: 'watering'
    });
  });

  it('keeps and requests the bed filter when the beds cannot be checked', () => {
    const { result } = renderFilters(`/reminders?bed=${OTHER_BED_ID}`, {
      status: 'unavailable'
    });

    expect(result.current.query).toEqual({
      status: 'pending',
      bedId: OTHER_BED_ID
    });
  });
});
