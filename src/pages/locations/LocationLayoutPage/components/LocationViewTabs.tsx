import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import TabList from '../../../../shared/components/TabList/TabList';
import {
  LOCATION_VIEW_TABS,
  type LocationViewTab
} from '../hooks/locationTabNavigation';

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

function tabId(tab: LocationViewTab): string {
  return `location-view-tab-${tab}`;
}

function panelId(tab: LocationViewTab): string {
  return `location-view-panel-${tab}`;
}

export default function LocationViewTabs({
  activeTab,
  onChange
}: LocationViewTabsProps): JSX.Element {
  return (
    <TabList
      label={t('weather.tabs.group')}
      tabs={TABS.map((tab) => ({
        key: tab.key,
        icon: tab.icon,
        content: <TabLabel tab={tab} />
      }))}
      selected={activeTab}
      onChange={onChange}
      tabId={tabId}
      panelId={panelId}
      className="location-view-tabs"
    />
  );
}
