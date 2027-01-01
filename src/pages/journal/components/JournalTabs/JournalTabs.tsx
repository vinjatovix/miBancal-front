import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import TabList from '../../../../shared/components/TabList/TabList';
import { journalPanelId, journalTabId } from '../../utils/journalRegion';
import type { JournalTab } from '../../utils/journalSearch';

export interface JournalTabsProps {
  readonly selected: JournalTab;
  readonly onChange: (tab: JournalTab) => void;
}

interface TabDefinition {
  readonly key: JournalTab;
  readonly labelKey: I18nKey;
  readonly icon: IconName;
}

const TABS: readonly TabDefinition[] = [
  { key: 'log', labelKey: 'journal.tabs.log', icon: 'menu_book' },
  { key: 'agenda', labelKey: 'journal.tabs.agenda', icon: 'calendar_today' }
];

export default function JournalTabs({ selected, onChange }: JournalTabsProps) {
  return (
    <TabList
      label={t('journal.tabs.group')}
      tabs={TABS.map(({ key, labelKey, icon }) => ({
        key,
        icon,
        content: <span>{t(labelKey)}</span>
      }))}
      selected={selected}
      onChange={onChange}
      tabId={journalTabId}
      panelId={journalPanelId}
    />
  );
}
