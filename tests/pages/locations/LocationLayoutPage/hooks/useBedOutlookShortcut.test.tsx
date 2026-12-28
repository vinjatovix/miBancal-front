import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useBedOutlookShortcut } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useBedOutlookShortcut';
import * as sharedLocationModule from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sharedLocation';

const START = '/locations/loc-1/layout?mode=plants';

function renderShortcut(bedId: string | null) {
  let latestLocation: ReturnType<typeof useLocation> | undefined;

  function LocationSpy() {
    latestLocation = useLocation();
    return null;
  }

  const hook = renderHook(() => useBedOutlookShortcut(bedId), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <MemoryRouter initialEntries={[START]}>
        <LocationSpy />
        {children}
      </MemoryRouter>
    )
  });

  return { ...hook, currentUrl: () => latestLocation };
}

describe('useBedOutlookShortcut', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the pest outlook of a bed in a shared location', () => {
    vi.spyOn(sharedLocationModule, 'useSharedLocationId').mockReturnValue(
      'loc-1'
    );
    const { result, currentUrl } = renderShortcut('bed-7');

    act(() => result.current());

    expect(currentUrl()?.search).toBe(
      '?mode=plants&tab=plagas&scope=crops&bed=bed-7'
    );
  });

  it('opens the pest outlook of the bed with my crops scope, keeping the rest of the address', () => {
    const { result, currentUrl } = renderShortcut('bed-7');

    act(() => result.current());

    expect(currentUrl()).toMatchObject({
      pathname: '/locations/loc-1/layout',
      search: '?mode=plants&tab=plagas&scope=crops&bed=bed-7'
    });
  });

  it('stays on the layout without a selected bed', () => {
    const { result, currentUrl } = renderShortcut(null);

    act(() => result.current());

    expect(currentUrl()).toMatchObject({
      pathname: '/locations/loc-1/layout',
      search: '?mode=plants'
    });
  });
});
