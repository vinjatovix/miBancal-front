import { describe, expect, it } from 'vitest';

import {
  countActiveFilters,
  hasActiveFilters,
  parseAgendaFilters,
  serializeAgendaFilters,
  toReminderListRequest,
  validateDateRange,
  type AgendaFilters
} from '../../../../src/pages/reminders/utils/agendaFilters';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const OTHER_BED_ID = '4fa85f64-5717-4562-b3fc-2c963f66afa7';

function parse(query: string, activeBedIds?: readonly string[]) {
  return parseAgendaFilters(new URLSearchParams(query), activeBedIds);
}

describe('parseAgendaFilters', () => {
  it.each(['', 'status=pending'])(
    'reads pending as the status of "%s"',
    (query) => {
      expect(parse(query)).toEqual({
        filters: { status: 'pending' },
        discarded: []
      });
    }
  );

  it.each(['completed', 'dismissed', 'all'] as const)(
    'accepts the status %s',
    (status) => {
      expect(parse(`status=${status}`).filters.status).toBe(status);
    }
  );

  it.each([
    ['status=archived', 'status'],
    ['type=mulching', 'type'],
    ['bed=no-es-uuid', 'bed'],
    ['from=2026-02-30', 'from'],
    ['to=2026-13-01', 'to']
  ] as const)('discards the invalid parameter in %s', (query, param) => {
    const { filters, discarded } = parse(query);

    expect(filters).toEqual({ status: 'pending' });
    expect(discarded).toEqual([param]);
  });

  it('reads every valid filter', () => {
    const { filters, discarded } = parse(
      `status=all&type=watering&bed=${BED_ID}&from=2026-12-01&to=2026-12-31`
    );

    expect(filters).toEqual({
      status: 'all',
      type: 'watering',
      bedId: BED_ID,
      from: '2026-12-01',
      to: '2026-12-31'
    });
    expect(discarded).toEqual([]);
  });

  it('keeps the first value of a repeated parameter', () => {
    expect(parse('type=pruning&type=watering').filters.type).toBe('pruning');
  });

  it('keeps a bed UUID while the active beds are not known', () => {
    expect(parse(`bed=${BED_ID}`).filters.bedId).toBe(BED_ID);
  });

  it('keeps a bed that is among the active beds', () => {
    expect(parse(`bed=${BED_ID}`, [BED_ID]).filters.bedId).toBe(BED_ID);
  });

  it('discards a bed UUID that is not among the active beds', () => {
    const { filters, discarded } = parse(`bed=${OTHER_BED_ID}`, [BED_ID]);

    expect(filters.bedId).toBeUndefined();
    expect(discarded).toEqual(['bed']);
  });

  it('discards each invalid date on its own', () => {
    const { filters, discarded } = parse('from=2026-12-01&to=31-12-2026');

    expect(filters).toEqual({ status: 'pending', from: '2026-12-01' });
    expect(discarded).toEqual(['to']);
  });

  it('discards both dates when the start is after the end', () => {
    const { filters, discarded } = parse('from=2026-12-31&to=2026-12-01');

    expect(filters).toEqual({ status: 'pending' });
    expect(discarded).toEqual(['from', 'to']);
  });

  it('ignores unrelated parameters', () => {
    expect(parse('page=3&tab=outlook')).toEqual({
      filters: { status: 'pending' },
      discarded: []
    });
  });
});

describe('serializeAgendaFilters', () => {
  it('leaves out the default status and the missing fields', () => {
    expect(serializeAgendaFilters({ status: 'pending' }).toString()).toBe('');
  });

  it('writes every filter in order', () => {
    const params = serializeAgendaFilters({
      status: 'completed',
      type: 'harvest',
      bedId: BED_ID,
      from: '2026-12-01',
      to: '2026-12-31'
    });

    expect(params.toString()).toBe(
      `status=completed&type=harvest&bed=${BED_ID}&from=2026-12-01&to=2026-12-31`
    );
  });

  it.each([
    'status=completed',
    `type=watering&bed=${BED_ID}`,
    'status=all&from=2026-12-01&to=2026-12-31',
    'to=2026-12-31'
  ])('restores the same URL from "%s"', (query) => {
    const { filters } = parse(query, [BED_ID]);

    expect(serializeAgendaFilters(filters).toString()).toBe(query);
  });
});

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

describe('active filters', () => {
  it.each<[AgendaFilters, boolean, number]>([
    [{ status: 'pending' }, false, 0],
    [{ status: 'all' }, true, 1],
    [{ status: 'pending', type: 'watering' }, true, 1],
    [
      {
        status: 'dismissed',
        type: 'pruning',
        bedId: BED_ID,
        from: '2026-12-01',
        to: '2026-12-02'
      },
      true,
      5
    ]
  ])(
    'detects and counts the active filters of %o',
    (filters, active, count) => {
      expect(hasActiveFilters(filters)).toBe(active);
      expect(countActiveFilters(filters)).toBe(count);
    }
  );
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
});
