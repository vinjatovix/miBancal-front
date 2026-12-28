import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { MemoryRouter, type NavigationType } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { useJournalSearch } from '../../../../src/pages/journal/hooks/useJournalSearch';
import LocationProbe from '../../reminders/LocationProbe';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const OTHER_BED_ID = '4fa85f64-5717-4562-b3fc-2c963f66afa7';
const CROP_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

function renderSearch(route: string) {
  const probe = {
    search: '',
    navigationType: undefined as NavigationType | undefined,
    writes: 0
  };
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe
        onLocation={(search, navigationType) => {
          probe.search = search;
          probe.navigationType = navigationType;
          probe.writes += 1;
        }}
      />
      {children}
    </MemoryRouter>
  );
  const view = renderHook(() => useJournalSearch(), { wrapper });
  return { ...view, probe };
}

const bedOfCrop = (cropId: string) => (cropId === CROP_ID ? BED_ID : undefined);

describe('useJournalSearch', () => {
  it('reads the journal of an empty address', () => {
    const { result } = renderSearch('/journal');

    expect(result.current.tab).toBe('log');
    expect(result.current.bedId).toBeUndefined();
    expect(result.current.log).toEqual({});
    expect(result.current.agenda).toEqual({ status: 'pending' });
    expect(result.current.logActiveFilterCount).toBe(0);
    expect(result.current.agendaActiveFilterCount).toBe(0);
  });

  it('reads every key of the address', () => {
    const { result } = renderSearch(
      `/journal?tab=agenda&bed=${BED_ID}&logType=harvest&agendaStatus=completed&agendaType=watering`
    );

    expect(result.current.tab).toBe('agenda');
    expect(result.current.bedId).toBe(BED_ID);
    expect(result.current.log).toEqual({ type: 'harvest' });
    expect(result.current.agenda).toEqual({
      status: 'completed',
      type: 'watering'
    });
  });

  it('never counts the bed among the active filters', () => {
    const { result } = renderSearch(
      `/journal?bed=${BED_ID}&logType=harvest&agendaStatus=all&agendaType=pruning`
    );

    expect(result.current.logActiveFilterCount).toBe(1);
    expect(result.current.agendaActiveFilterCount).toBe(2);
  });

  it('normalizes the address once without adding a history entry', async () => {
    const { result, probe } = renderSearch(
      '/journal?agendaType=xxx&bed=no-es-uuid&logType=harvest'
    );

    await waitFor(() => expect(probe.search).toBe('?logType=harvest'));
    expect(probe.navigationType).toBe('REPLACE');
    expect(probe.writes).toBe(2);
    expect(result.current.log).toEqual({ type: 'harvest' });
  });

  it('leaves a clean address untouched', async () => {
    const { probe } = renderSearch(`/journal?bed=${BED_ID}`);

    await waitFor(() => expect(probe.search).toBe(`?bed=${BED_ID}`));
    expect(probe.navigationType).toBe('POP');
    expect(probe.writes).toBe(1);
  });

  it.each(['log', 'agenda'] as const)(
    'writes the tab %s and replaces the history entry',
    async (tab) => {
      const { result, probe } = renderSearch('/journal?logType=harvest');

      act(() => result.current.setTab(tab));

      await waitFor(() =>
        expect(probe.search).toBe(`?tab=${tab}&logType=harvest`)
      );
      expect(probe.navigationType).toBe('REPLACE');
      expect(result.current.tab).toBe(tab);
    }
  );

  it('changes the bed with a new history entry and keeps the panel filters', async () => {
    const { result, probe } = renderSearch(
      '/journal?tab=agenda&logType=harvest&agendaType=watering'
    );

    act(() => result.current.setBed(BED_ID, bedOfCrop));

    await waitFor(() =>
      expect(probe.search).toBe(
        `?tab=agenda&bed=${BED_ID}&logType=harvest&agendaType=watering`
      )
    );
    expect(probe.navigationType).toBe('PUSH');
  });

  it('drops a crop that is not in the new bed in the same write', async () => {
    const { result, probe } = renderSearch(
      `/journal?bed=${BED_ID}&logCrop=${CROP_ID}`
    );

    act(() => result.current.setBed(OTHER_BED_ID, bedOfCrop));

    await waitFor(() => expect(probe.search).toBe(`?bed=${OTHER_BED_ID}`));
    expect(probe.navigationType).toBe('PUSH');
  });

  it('keeps the crop of the chosen bed and with every bed', async () => {
    const { result, probe } = renderSearch(`/journal?logCrop=${CROP_ID}`);

    act(() => result.current.setBed(BED_ID, bedOfCrop));
    await waitFor(() =>
      expect(probe.search).toBe(`?bed=${BED_ID}&logCrop=${CROP_ID}`)
    );

    act(() => result.current.setBed(undefined, bedOfCrop));
    await waitFor(() => expect(probe.search).toBe(`?logCrop=${CROP_ID}`));
  });

  it('changes only the cultivation log keys', async () => {
    const { result, probe } = renderSearch(
      `/journal?tab=agenda&bed=${BED_ID}&agendaType=watering`
    );

    act(() =>
      result.current.setLogFilters({
        type: 'pruning',
        plantInstanceId: CROP_ID
      })
    );

    await waitFor(() =>
      expect(probe.search).toBe(
        `?tab=agenda&bed=${BED_ID}&logType=pruning&logCrop=${CROP_ID}&agendaType=watering`
      )
    );
    expect(probe.navigationType).toBe('PUSH');
    expect(result.current.logActiveFilterCount).toBe(2);
  });

  it('clears only the cultivation log keys', async () => {
    const { result, probe } = renderSearch(
      `/journal?tab=log&bed=${BED_ID}&logType=harvest&agendaStatus=all`
    );

    act(() => result.current.clearLogFilters());

    await waitFor(() =>
      expect(probe.search).toBe(`?tab=log&bed=${BED_ID}&agendaStatus=all`)
    );
    expect(probe.navigationType).toBe('PUSH');
  });

  it('changes only the agenda keys', async () => {
    const { result, probe } = renderSearch(
      `/journal?bed=${BED_ID}&logType=harvest`
    );

    act(() =>
      result.current.setAgendaFilters({ status: 'all', type: 'harvest' })
    );

    await waitFor(() =>
      expect(probe.search).toBe(
        `?bed=${BED_ID}&logType=harvest&agendaStatus=all&agendaType=harvest`
      )
    );
    expect(probe.navigationType).toBe('PUSH');
    expect(result.current.agenda).toEqual({ status: 'all', type: 'harvest' });
  });

  it('clears only the agenda keys', async () => {
    const { result, probe } = renderSearch(
      `/journal?tab=agenda&bed=${BED_ID}&logType=harvest&agendaStatus=dismissed&agendaFrom=2026-12-01`
    );

    act(() => result.current.clearAgendaFilters());

    await waitFor(() =>
      expect(probe.search).toBe(`?tab=agenda&bed=${BED_ID}&logType=harvest`)
    );
    expect(result.current.agenda).toEqual({ status: 'pending' });
  });

  it.each([
    [true, true, `?bed=${BED_ID}&permission=editor&logCrop=${CROP_ID}`],
    [true, false, `?bed=${BED_ID}&permission=editor`],
    [false, false, '?permission=editor']
  ])(
    'choosing gardens, keeps the bed (%s) and the crop (%s) that fit',
    async (isBedKept, isCropKept, expected) => {
      const { result, probe } = renderSearch(
        `/journal?bed=${BED_ID}&logCrop=${CROP_ID}`
      );

      act(() =>
        result.current.setPermission('editor', {
          isBedKept: () => isBedKept,
          isCropKept: () => isCropKept
        })
      );

      await waitFor(() => expect(probe.search).toBe(expected));
      expect(probe.navigationType).toBe('PUSH');
    }
  );
});
