import { useRef, type JSX, type KeyboardEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import {
  LOCATION_VIEW_TABS,
  type LocationViewTab
} from '../hooks/locationTabNavigation';
import { useSharedLocationId } from '../hooks/sharedLocation';

import './locationViewTabs.css';

export interface LocationViewTabsProps {
  readonly activeTab: LocationViewTab;
  readonly onChange: (tab: LocationViewTab) => void;
}

interface TabDefinition {
  readonly key: LocationViewTab;
  readonly labelKey: I18nKey;
  readonly shortLabelKey?: I18nKey;
  readonly icon: IconName;
}

const TABS: readonly TabDefinition[] = [
  {
    key: LOCATION_VIEW_TABS.plan,
    labelKey: 'weather.tabs.plano',
    icon: 'layers'
  },
  {
    key: LOCATION_VIEW_TABS.weather,
    labelKey: 'weather.tabs.clima',
    icon: 'sunny'
  },
  {
    key: LOCATION_VIEW_TABS.outlook,
    labelKey: 'weather.tabs.plagas',
    shortLabelKey: 'weather.tabs.plagasShort',
    icon: 'crisis_alert'
  }
];

const SHARED_TABS = TABS.filter(
  ({ key }) => key !== LOCATION_VIEW_TABS.outlook
);

function TabLabel({ tab }: { readonly tab: TabDefinition }): JSX.Element {
  if (tab.shortLabelKey === undefined) {
    return <span>{t(tab.labelKey)}</span>;
  }
  return (
    <>
      <span className="location-view-tabs__label--long">{t(tab.labelKey)}</span>
      <span className="location-view-tabs__label--short" aria-hidden="true">
        {t(tab.shortLabelKey)}
      </span>
    </>
  );
}

export default function LocationViewTabs({
  activeTab,
  onChange
}: LocationViewTabsProps): JSX.Element {
  const tabs = useSharedLocationId() === undefined ? TABS : SHARED_TABS;
  const refs = useRef<Map<LocationViewTab, HTMLButtonElement>>(new Map());

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ): void => {
    let nextIndex: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else {
      return;
    }
    event.preventDefault();
    const next = tabs[nextIndex].key;
    onChange(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div
      className="location-view-tabs"
      role="tablist"
      aria-label={t('weather.tabs.group')}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            ref={(element) => {
              if (element) refs.current.set(tab.key, element);
              else refs.current.delete(tab.key);
            }}
            type="button"
            role="tab"
            id={`location-view-tab-${tab.key}`}
            aria-selected={isActive}
            aria-controls={`location-view-panel-${tab.key}`}
            tabIndex={isActive ? 0 : -1}
            className={
              isActive
                ? 'location-view-tabs__tab is-active'
                : 'location-view-tabs__tab'
            }
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            <Icon name={tab.icon} decorative />
            <TabLabel tab={tab} />
          </button>
        );
      })}
    </div>
  );
}
