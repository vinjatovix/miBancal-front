import { CULTIVATION_LOG_TITLE_ID } from '../../cultivationLog/utils/logFocus';
import { AGENDA_TITLE_ID } from '../../reminders/utils/reminderFocus';
import type { JournalTab } from './journalSearch';

export type JournalLayout = 'split' | 'tabs';

export interface JournalRegionProps {
  readonly id: string;
  readonly role?: 'tabpanel';
  readonly 'aria-labelledby': string;
  readonly hidden: boolean;
}

const TITLE_IDS: Record<JournalTab, string> = {
  log: CULTIVATION_LOG_TITLE_ID,
  agenda: AGENDA_TITLE_ID
};

export function journalTabId(tab: JournalTab): string {
  return `journal-tab-${tab}`;
}

export function journalPanelId(tab: JournalTab): string {
  return `journal-panel-${tab}`;
}

export function journalRegion(
  panel: JournalTab,
  selectedTab: JournalTab,
  layout: JournalLayout
): JournalRegionProps {
  if (layout === 'split') {
    return {
      id: journalPanelId(panel),
      'aria-labelledby': TITLE_IDS[panel],
      hidden: false
    };
  }
  return {
    id: journalPanelId(panel),
    role: 'tabpanel',
    'aria-labelledby': journalTabId(panel),
    hidden: panel !== selectedTab
  };
}
