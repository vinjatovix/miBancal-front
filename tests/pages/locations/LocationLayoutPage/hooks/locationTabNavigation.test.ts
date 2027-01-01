import { describe, expect, it } from 'vitest';

import {
  isLocationViewChange,
  resolveLocationViewTab
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/locationTabNavigation';

const PATH = '/locations/loc-1/layout';

function transition(
  currentSearch: string,
  nextSearch: string,
  nextPathname = PATH
) {
  return {
    currentLocation: { pathname: PATH, search: currentSearch },
    nextLocation: { pathname: nextPathname, search: nextSearch }
  };
}

describe('resolveLocationViewTab', () => {
  it.each([null, 'plano', 'otro'])('resolves %s to the layout tab', (tab) => {
    expect(resolveLocationViewTab(tab)).toBe('plano');
  });

  it.each(['clima', 'plagas'] as const)('resolves %s to itself', (tab) => {
    expect(resolveLocationViewTab(tab)).toBe(tab);
  });
});

describe('isLocationViewChange', () => {
  it('is a change when the pathname changes', () => {
    expect(isLocationViewChange(transition('', '', '/plants'))).toBe(true);
  });

  it('is a change from the default tab to the weather tab', () => {
    expect(isLocationViewChange(transition('', '?tab=clima'))).toBe(true);
  });

  it('is a change from the weather tab to the pests tab', () => {
    expect(isLocationViewChange(transition('?tab=clima', '?tab=plagas'))).toBe(
      true
    );
  });

  it.each(['?tab=clima', '?tab=plagas'])(
    'is not a change to go back from %s to the layout tab',
    (search) => {
      expect(isLocationViewChange(transition(search, '?tab=plano'))).toBe(
        false
      );
    }
  );

  it('is a change from the weather tab to the plan of another location', () => {
    expect(
      isLocationViewChange(
        transition('?tab=clima', '', '/locations/loc-2/layout')
      )
    ).toBe(true);
  });

  it('is not a change when only the bed parameter changes', () => {
    expect(isLocationViewChange(transition('?bed=bed-1', ''))).toBe(false);
  });

  it('is not a change from the default tab to the explicit layout tab', () => {
    expect(isLocationViewChange(transition('', '?tab=plano'))).toBe(false);
  });
});
