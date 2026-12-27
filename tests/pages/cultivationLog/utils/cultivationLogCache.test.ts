import type { InfiniteData } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { withoutLogEntry } from '../../../../src/pages/cultivationLog/utils/cultivationLogCache';
import type { CultivationLogPage } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildHarvestEntry,
  buildWateringEntry,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';

const first = buildWateringEntry({ id: logEntryId(1) });
const second = buildHarvestEntry({ id: logEntryId(2) });
const third = buildWateringEntry({ id: logEntryId(3) });

const CACHED: InfiniteData<CultivationLogPage, string | undefined> = {
  pages: [
    buildCultivationLogPage([first, second], 'cursor-2'),
    buildCultivationLogPage([third])
  ],
  pageParams: [undefined, 'cursor-2']
};

describe('withoutLogEntry', () => {
  it('removes the entry from its page and keeps the cursors', () => {
    expect(withoutLogEntry(CACHED, second.id)).toEqual({
      pages: [
        buildCultivationLogPage([first], 'cursor-2'),
        buildCultivationLogPage([third])
      ],
      pageParams: [undefined, 'cursor-2']
    });
  });

  it('accepts an empty cache', () => {
    expect(withoutLogEntry(undefined, second.id)).toBeUndefined();
  });
});
