import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { useSeedLotFilters } from '../../../../src/pages/seeds/hooks/useSeedLotFilters';

const VALID_PLANT_ID = '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b';
const OTHER_PLANT_ID = '6f1c2d3e-4b5a-4968-8776-5a4b3c2d1e0f';

function renderFilters(initialEntry = '/seeds') {
  function Wrapper({ children }: { readonly children: React.ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
    );
  }

  return renderHook(
    () => {
      const filters = useSeedLotFilters();
      const location = useLocation();
      return { ...filters, search: location.search };
    },
    { wrapper: Wrapper }
  );
}

describe('useSeedLotFilters', () => {
  it('returns default page 1 and undefined plantId when URL has no params', () => {
    const { result } = renderFilters('/seeds');

    expect(result.current.page).toBe(1);
    expect(result.current.plantId).toBeUndefined();
  });

  it('parses valid plantId and page from URL search params', () => {
    const { result } = renderFilters(`/seeds?plantId=${VALID_PLANT_ID}&page=3`);

    expect(result.current.plantId).toBe(VALID_PLANT_ID);
    expect(result.current.page).toBe(3);
  });

  it('ignores a non-uuid plantId in URL', () => {
    const { result } = renderFilters('/seeds?plantId=not-a-valid-uuid&page=2');

    expect(result.current.plantId).toBeUndefined();
    expect(result.current.page).toBe(2);
  });

  it.each(['0', '-1', 'abc', ''])(
    'falls back to page 1 for invalid page value "%s"',
    (pageValue) => {
      const { result } = renderFilters(`/seeds?page=${pageValue}`);

      expect(result.current.page).toBe(1);
    }
  );

  it('changing plantId clears page from the URL', () => {
    const { result } = renderFilters(`/seeds?plantId=${VALID_PLANT_ID}&page=4`);

    act(() => {
      result.current.setPlantId(OTHER_PLANT_ID);
    });

    expect(result.current.plantId).toBe(OTHER_PLANT_ID);
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe(`?plantId=${OTHER_PLANT_ID}`);
  });

  it('clearing plantId clears page from the URL', () => {
    const { result } = renderFilters(`/seeds?plantId=${VALID_PLANT_ID}&page=3`);

    act(() => {
      result.current.setPlantId(undefined);
    });

    expect(result.current.plantId).toBeUndefined();
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe('');
  });

  it('changing page updates page in URL while preserving plantId', () => {
    const { result } = renderFilters(`/seeds?plantId=${VALID_PLANT_ID}`);

    act(() => {
      result.current.setPage(2);
    });

    expect(result.current.plantId).toBe(VALID_PLANT_ID);
    expect(result.current.page).toBe(2);
    expect(result.current.search).toContain('page=2');
    expect(result.current.search).toContain(`plantId=${VALID_PLANT_ID}`);
  });
});
