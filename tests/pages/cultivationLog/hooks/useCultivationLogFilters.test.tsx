import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter, type NavigationType } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { useCultivationLogFilters } from '../../../../src/pages/cultivationLog/hooks/useCultivationLogFilters';
import {
  LOG_BED_ID,
  LOG_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import LocationProbe from '../../reminders/LocationProbe';

function renderFilters(route: string) {
  const probe = {
    search: '',
    navigationType: undefined as NavigationType | undefined
  };
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe
        onLocation={(search, navigationType) => {
          probe.search = search;
          probe.navigationType = navigationType;
        }}
      />
      {children}
    </MemoryRouter>
  );
  const view = renderHook(() => useCultivationLogFilters(), { wrapper });
  return { ...view, probe };
}

describe('useCultivationLogFilters', () => {
  it('reads the filters of the address', () => {
    const { result } = renderFilters(
      `/cultivation-log?type=harvest&bed=${LOG_BED_ID}`
    );

    expect(result.current.filters).toEqual({
      type: 'harvest',
      bedId: LOG_BED_ID
    });
    expect(result.current.activeFilterCount).toBe(2);
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it('writes a change into the address', () => {
    const { result, probe } = renderFilters('/cultivation-log');

    act(() => result.current.setFilters({ plantInstanceId: LOG_CROP_ID }));

    expect(probe.search).toBe(`?crop=${LOG_CROP_ID}`);
    expect(probe.navigationType).toBe('PUSH');
  });

  it('replaces an address with values it cannot use', async () => {
    const { result, probe } = renderFilters(
      `/cultivation-log?type=xxx&bed=123&crop=${LOG_CROP_ID}`
    );

    await waitFor(() => expect(probe.search).toBe(`?crop=${LOG_CROP_ID}`));
    expect(probe.navigationType).toBe('REPLACE');
    expect(result.current.filters).toEqual({ plantInstanceId: LOG_CROP_ID });
  });

  it('clears every filter', () => {
    const { result, probe } = renderFilters(
      `/cultivation-log?type=harvest&bed=${LOG_BED_ID}`
    );

    act(() => result.current.clearFilters());

    expect(probe.search).toBe('');
    expect(result.current.hasActiveFilters).toBe(false);
  });
});
