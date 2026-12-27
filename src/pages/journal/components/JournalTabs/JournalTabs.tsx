import { useRef, type KeyboardEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import { journalPanelId, journalTabId } from '../../utils/journalRegion';
import type { JournalTab } from '../../utils/journalSearch';

import './journalTabs.css';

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

const STEPS: ReadonlyMap<string, number> = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1]
]);

export default function JournalTabs({ selected, onChange }: JournalTabsProps) {
  const refs = useRef<Map<JournalTab, HTMLButtonElement>>(new Map());

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const step = STEPS.get(event.key);
    if (step === undefined) return;
    event.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length].key;
    onChange(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div
      className="journal-tabs"
      role="tablist"
      aria-label={t('journal.tabs.group')}
    >
      {TABS.map((tab, index) => {
        const isSelected = tab.key === selected;
        return (
          <button
            key={tab.key}
            ref={(element) => {
              if (element) refs.current.set(tab.key, element);
              else refs.current.delete(tab.key);
            }}
            type="button"
            role="tab"
            id={journalTabId(tab.key)}
            aria-selected={isSelected}
            aria-controls={journalPanelId(tab.key)}
            tabIndex={isSelected ? 0 : -1}
            className={
              isSelected ? 'journal-tabs__tab is-selected' : 'journal-tabs__tab'
            }
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <Icon name={tab.icon} decorative />
            <span>{t(tab.labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
}
