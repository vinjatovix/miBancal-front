import { describe, expect, it } from 'vitest';

import {
  entriesOfPages,
  groupEntriesByDay
} from '../../../../src/pages/cultivationLog/utils/logDayGroups';
import {
  buildHarvestEntry,
  buildWateringEntry,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';

const FIRST = buildWateringEntry({
  id: logEntryId(1),
  date: '2026-12-09',
  permission: 'owner'
});
const SECOND = buildHarvestEntry({
  id: logEntryId(2),
  date: '2026-12-08',
  permission: 'owner'
});
const THIRD = buildWateringEntry({
  id: logEntryId(3),
  date: '2026-12-08',
  permission: 'owner'
});

describe('entriesOfPages', () => {
  it('joins the pages without repeating an entry', () => {
    const pages = [
      buildCultivationLogPage([FIRST, SECOND], 'cursor-2'),
      buildCultivationLogPage([SECOND, THIRD])
    ];

    expect(entriesOfPages(pages)).toEqual([FIRST, SECOND, THIRD]);
  });
});

describe('groupEntriesByDay', () => {
  it('opens one group per day and keeps the order of the server', () => {
    expect(groupEntriesByDay([FIRST, THIRD, SECOND])).toEqual([
      { date: '2026-12-09', entries: [FIRST] },
      { date: '2026-12-08', entries: [THIRD, SECOND] }
    ]);
  });

  it('does not sort the days', () => {
    const groups = groupEntriesByDay([SECOND, FIRST]);

    expect(groups.map((group) => group.date)).toEqual([
      '2026-12-08',
      '2026-12-09'
    ]);
  });

  it('keeps together a day split between two pages', () => {
    const pages = [
      buildCultivationLogPage([FIRST, SECOND], 'cursor-2'),
      buildCultivationLogPage([THIRD])
    ];

    expect(groupEntriesByDay(entriesOfPages(pages))).toEqual([
      { date: '2026-12-09', entries: [FIRST] },
      { date: '2026-12-08', entries: [SECOND, THIRD] }
    ]);
  });
});
