import { describe, expect, it } from 'vitest';

import {
  countActiveFilters,
  hasActiveFilters,
  isAgendaStatus,
  toReminderListRequest,
  validateDateRange,
  type AgendaPanelFilters
} from '../../../../src/pages/reminders/utils/agendaFilters';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

describe('validateDateRange', () => {
  it.each([
    [undefined, undefined],
    ['2026-12-01', undefined],
    [undefined, '2026-12-01'],
    ['2026-12-01', '2026-12-01'],
    ['2026-12-01', '2026-12-31']
  ])('accepts the range %s to %s', (from, to) => {
    expect(validateDateRange(from, to)).toEqual({ ok: true });
  });

  it('rejects a start after the end on the start field', () => {
    expect(validateDateRange('2026-12-31', '2026-12-01')).toEqual({
      ok: false,
      field: 'from'
    });
  });
});

describe('isAgendaStatus', () => {
  it.each(['pending', 'completed', 'dismissed', 'all'])(
    'accepts %s',
    (value) => {
      expect(isAgendaStatus(value)).toBe(true);
    }
  );

  it('rejects an unknown status', () => {
    expect(isAgendaStatus('archived')).toBe(false);
  });
});

describe('active filters', () => {
  it.each<[AgendaPanelFilters, boolean, number]>([
    [{ status: 'pending' }, false, 0],
    [{ status: 'all' }, true, 1],
    [{ status: 'pending', type: 'watering' }, true, 1],
    [
      {
        status: 'dismissed',
        type: 'pruning',
        from: '2026-12-01',
        to: '2026-12-02'
      },
      true,
      4
    ]
  ])(
    'detects and counts the active filters of %o',
    (filters, active, count) => {
      expect(hasActiveFilters(filters)).toBe(active);
      expect(countActiveFilters(filters)).toBe(count);
    }
  );

  it('never counts the bed', () => {
    const filters = { status: 'pending', bedId: BED_ID } as const;

    expect(countActiveFilters(filters)).toBe(0);
  });

  it('never counts permission', () => {
    const filters = { status: 'pending', permission: 'editor' } as const;

    expect(countActiveFilters(filters)).toBe(0);
  });
});

describe('toReminderListRequest', () => {
  it('maps the default agenda', () => {
    expect(toReminderListRequest({ status: 'pending' }, 1)).toEqual({
      status: 'pending',
      page: 1,
      limit: 50
    });
  });

  it('leaves the status out for every status and maps the other filters', () => {
    expect(
      toReminderListRequest(
        {
          status: 'all',
          type: 'watering',
          bedId: BED_ID,
          from: '2026-12-01',
          to: '2026-12-31'
        },
        2
      )
    ).toEqual({
      type: 'watering',
      bedId: BED_ID,
      scheduledFrom: '2026-12-01',
      scheduledTo: '2026-12-31',
      page: 2,
      limit: 50
    });
  });

  it('carries permission to the request', () => {
    expect(
      toReminderListRequest({ status: 'pending', permission: 'editor' }, 1)
    ).toEqual({
      status: 'pending',
      permission: 'editor',
      page: 1,
      limit: 50
    });
  });
});
