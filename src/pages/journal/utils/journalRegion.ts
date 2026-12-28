import { CULTIVATION_LOG_TITLE_ID } from '../../cultivationLog/utils/logFocus';
import { AGENDA_TITLE_ID } from '../../reminders/utils/reminderFocus';
import { JOURNAL_TABS, type JournalTab } from './journalSearch';

export const JOURNAL_LAYOUTS = {
  split: 'split',
  tabs: 'tabs'
} as const;

export type JournalLayout =
  (typeof JOURNAL_LAYOUTS)[keyof typeof JOURNAL_LAYOUTS];

export interface JournalRegionProps {
  readonly id: string;
  readonly role?: 'tabpanel';
  readonly 'aria-labelledby': string;
  readonly hidden: boolean;
}

const TITLE_IDS: Record<JournalTab, string> = {
  [JOURNAL_TABS.log]: CULTIVATION_LOG_TITLE_ID,
  [JOURNAL_TABS.agenda]: AGENDA_TITLE_ID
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
  if (layout === JOURNAL_LAYOUTS.split) {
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
