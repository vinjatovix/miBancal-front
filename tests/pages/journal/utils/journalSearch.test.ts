import { describe, expect, it } from 'vitest';

import {
  readJournalSearch,
  writeJournalSearch,
  type JournalSearch
} from '../../../../src/pages/journal/utils/journalSearch';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const CROP_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

function read(query: string) {
  return readJournalSearch(new URLSearchParams(query));
}

const EMPTY: JournalSearch = {
  log: {},
  agenda: { status: 'pending' }
};

describe('readJournalSearch', () => {
  it('reads an empty address as the default journal', () => {
    expect(read('')).toEqual({ search: EMPTY, isClean: true });
  });

  it.each(['log', 'agenda'] as const)('reads the tab %s', (tab) => {
    expect(read(`tab=${tab}`)).toEqual({
      search: { ...EMPTY, tab },
      isClean: true
    });
  });

  it('drops an unknown tab and marks the address as dirty', () => {
    expect(read('tab=otra')).toEqual({ search: EMPTY, isClean: false });
  });

  it('keeps a well formed bed even if it no longer exists', () => {
    expect(read(`bed=${BED_ID}`)).toEqual({
      search: { ...EMPTY, bedId: BED_ID },
      isClean: true
    });
  });

  it('drops a malformed bed', () => {
    expect(read('bed=no-es-uuid')).toEqual({ search: EMPTY, isClean: false });
  });

  it('reads the filters of the cultivation log', () => {
    expect(read(`logType=harvest&logCrop=${CROP_ID}`).search.log).toEqual({
      type: 'harvest',
      plantInstanceId: CROP_ID
    });
  });

  it('reads the date filters of the cultivation log', () => {
    expect(read('logFrom=2026-12-01&logTo=2026-12-31').search.log).toEqual({
      from: '2026-12-01',
      to: '2026-12-31'
    });
  });

  it('drops reversed cultivation log date range and marks search dirty', () => {
    expect(read('logFrom=2026-12-31&logTo=2026-12-01')).toEqual({
      search: EMPTY,
      isClean: false
    });
  });

  it.each(['logType=xxx', 'logCrop=abc', 'logFrom=malformed', 'logTo=no-date'])(
    'drops the invalid %s',
    (query) => {
      expect(read(query)).toEqual({ search: EMPTY, isClean: false });
    }
  );

  it.each(['pending', 'completed', 'dismissed', 'all'] as const)(
    'reads the agenda status %s',
    (status) => {
      expect(read(`agendaStatus=${status}`).search.agenda.status).toBe(status);
    }
  );

  it('reads every filter of the agenda', () => {
    expect(
      read(
        'agendaStatus=all&agendaType=watering&agendaFrom=2026-12-01&agendaTo=2026-12-31'
      )
    ).toEqual({
      search: {
        ...EMPTY,
        agenda: {
          status: 'all',
          type: 'watering',
          from: '2026-12-01',
          to: '2026-12-31'
        }
      },
      isClean: true
    });
  });

  it.each([
    'agendaStatus=archived',
    'agendaType=pestCheck',
    'agendaFrom=2026-02-30',
    'agendaTo=2026-13-01'
  ])('drops the invalid %s', (query) => {
    expect(read(query)).toEqual({ search: EMPTY, isClean: false });
  });

  it('drops both dates when the start is after the end', () => {
    expect(read('agendaFrom=2026-12-31&agendaTo=2026-12-01')).toEqual({
      search: EMPTY,
      isClean: false
    });
  });

  it('drops an unknown key and marks the address as dirty', () => {
    expect(read('foo=1&agendaStatus=all')).toEqual({
      search: { ...EMPTY, agenda: { status: 'all' } },
      isClean: false
    });
  });

  it('keeps the first value of a repeated key and marks the address as dirty', () => {
    expect(read('logType=pruning&logType=watering')).toEqual({
      search: { ...EMPTY, log: { type: 'pruning' } },
      isClean: false
    });
  });

  it('keeps the cultivation log filters when an agenda value is invalid', () => {
    expect(read('agendaType=xxx&logType=harvest').search).toEqual({
      ...EMPTY,
      log: { type: 'harvest' }
    });
  });

  it('keeps the agenda filters when a cultivation log value is invalid', () => {
    expect(read('logType=xxx&agendaType=watering').search).toEqual({
      ...EMPTY,
      agenda: { status: 'pending', type: 'watering' }
    });
  });

  it('keeps a valid tab while it cleans the address', () => {
    expect(read('tab=agenda&foo=1').search.tab).toBe('agenda');
  });
});

describe('writeJournalSearch', () => {
  it('writes nothing for the default journal', () => {
    expect(writeJournalSearch(EMPTY).toString()).toBe('');
  });

  it('writes every key in order', () => {
    const params = writeJournalSearch({
      tab: 'agenda',
      bedId: BED_ID,
      log: { type: 'harvest', plantInstanceId: CROP_ID },
      agenda: {
        status: 'completed',
        type: 'watering',
        from: '2026-12-01',
        to: '2026-12-31'
      }
    });

    expect([...params.keys()]).toEqual([
      'tab',
      'bed',
      'logType',
      'logCrop',
      'agendaStatus',
      'agendaType',
      'agendaFrom',
      'agendaTo'
    ]);
  });

  it('writes the tab log when it is chosen', () => {
    expect(writeJournalSearch({ ...EMPTY, tab: 'log' }).toString()).toBe(
      'tab=log'
    );
  });

  it('leaves out the default agenda status', () => {
    expect(
      writeJournalSearch({
        ...EMPTY,
        agenda: { status: 'pending', type: 'pruning' }
      }).toString()
    ).toBe('agendaType=pruning');
  });

  it.each([
    'tab=agenda',
    `bed=${BED_ID}&logType=harvest`,
    'logFrom=2026-12-01&logTo=2026-12-31',
    'agendaStatus=all&agendaFrom=2026-12-01&agendaTo=2026-12-31',
    `tab=log&bed=${BED_ID}&logCrop=${CROP_ID}&agendaType=watering`
  ])('restores the same address from "%s"', (query) => {
    expect(writeJournalSearch(read(query).search).toString()).toBe(query);
  });

  it.each([
    ['agendaType=xxx&logType=harvest', 'logType=harvest'],
    [`bed=no-es-uuid&logType=harvest`, 'logType=harvest'],
    ['tab=otra', ''],
    ['foo=1&agendaStatus=all', 'agendaStatus=all']
  ])('normalizes "%s" into "%s"', (query, normalized) => {
    expect(writeJournalSearch(read(query).search).toString()).toBe(normalized);
  });
});
