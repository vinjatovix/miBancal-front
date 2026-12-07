import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import { useIsDesktop } from '../../../../../shared/hooks/useIsDesktop';
import OutlookDisclosure from './OutlookDisclosure';

interface LegendItem {
  readonly modifiers: string;
  readonly label: I18nKey;
  readonly event?: boolean;
}

const SEASON_ITEMS: readonly LegendItem[] = [
  {
    modifiers: 'weather-risk-day--in-season',
    label: 'anomalyOutlook.weatherRisks.legend.inSeason'
  },
  {
    modifiers: 'weather-risk-day--out-of-season',
    label: 'anomalyOutlook.weatherRisks.legend.outOfSeason'
  }
];

const CRITERIA_ITEMS: readonly LegendItem[] = [
  {
    modifiers: 'weather-risk-day--out-of-season weather-risk-day--met',
    label: 'anomalyOutlook.weatherRisks.legend.met'
  },
  {
    modifiers:
      'weather-risk-day--out-of-season weather-risk-day--without-weather',
    label: 'anomalyOutlook.weatherRisks.legend.withoutWeather'
  },
  {
    modifiers: 'weather-risk-day--out-of-season weather-risk-day--unknown',
    label: 'anomalyOutlook.weatherRisks.legend.unknown'
  },
  {
    modifiers: 'weather-risk-day--out-of-season weather-risk-day--event-single',
    label: 'anomalyOutlook.weatherRisks.legend.event',
    event: true
  }
];

const TODAY_ITEM: LegendItem = {
  modifiers: 'weather-risk-day--out-of-season weather-risk-day--today',
  label: 'anomalyOutlook.weatherRisks.legend.today'
};

interface WeatherRiskLegendProps {
  readonly anyWithCriteria: boolean;
}

function LegendEntry({ item }: { readonly item: LegendItem }): JSX.Element {
  return (
    <li className="weather-risk-legend__item">
      <span className="weather-risk-legend__sample" aria-hidden="true">
        <span className={`weather-risk-day ${item.modifiers}`}>
          <span className="weather-risk-day__cell">
            <span className="weather-risk-day__mark" />
          </span>
          {item.event && <span className="weather-risk-day__event" />}
        </span>
      </span>
      <span className="weather-risk-legend__label">{t(item.label)}</span>
    </li>
  );
}

export default function WeatherRiskLegend({
  anyWithCriteria
}: WeatherRiskLegendProps): JSX.Element {
  const isDesktop = useIsDesktop();
  const items = [
    ...SEASON_ITEMS,
    ...(anyWithCriteria ? CRITERIA_ITEMS : []),
    TODAY_ITEM
  ];

  return (
    <OutlookDisclosure
      label={t('anomalyOutlook.weatherRisks.legend.title')}
      headingLevel={4}
      defaultExpanded={isDesktop}
    >
      <ul className="weather-risk-legend__list">
        {items.map((item) => (
          <LegendEntry key={item.label} item={item} />
        ))}
      </ul>
    </OutlookDisclosure>
  );
}
