import { describe, expect, it } from 'vitest';

import { CULTIVATION_LOG_TITLE_ID } from '../../../../src/pages/cultivationLog/utils/logFocus';
import { journalRegion } from '../../../../src/pages/journal/utils/journalRegion';
import { AGENDA_TITLE_ID } from '../../../../src/pages/reminders/utils/reminderFocus';

describe('journalRegion', () => {
  it.each([
    ['log', CULTIVATION_LOG_TITLE_ID],
    ['agenda', AGENDA_TITLE_ID]
  ] as const)(
    'names the %s region after its title in the split view',
    (panel, titleId) => {
      expect(journalRegion(panel, 'log', 'split')).toEqual({
        id: `journal-panel-${panel}`,
        'aria-labelledby': titleId,
        hidden: false
      });
    }
  );

  it('shows both panels in the split view whatever the tab', () => {
    expect(journalRegion('log', 'agenda', 'split').hidden).toBe(false);
    expect(journalRegion('agenda', 'log', 'split').hidden).toBe(false);
  });

  it.each(['log', 'agenda'] as const)(
    'makes the %s panel a tab panel named after its tab',
    (panel) => {
      expect(journalRegion(panel, panel, 'tabs')).toEqual({
        id: `journal-panel-${panel}`,
        role: 'tabpanel',
        'aria-labelledby': `journal-tab-${panel}`,
        hidden: false
      });
    }
  );

  it('hides the panel of the tab that is not selected', () => {
    expect(journalRegion('log', 'agenda', 'tabs').hidden).toBe(true);
    expect(journalRegion('agenda', 'log', 'tabs').hidden).toBe(true);
  });
});
