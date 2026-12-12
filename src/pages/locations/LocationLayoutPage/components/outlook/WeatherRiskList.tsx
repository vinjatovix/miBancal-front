import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import OutlookEntryGroups from './OutlookEntryGroups';
import type { OutlookCropContext } from './threatenedCropsView';
import WeatherRiskCard from './WeatherRiskCard';
import type { WeatherRiskEntryView } from './weatherRiskView';

export interface WeatherRiskListProps {
  readonly asOf: string;
  readonly prominent: readonly WeatherRiskEntryView[];
  readonly quiet: readonly WeatherRiskEntryView[];
  readonly unrated: readonly WeatherRiskEntryView[];
  readonly cropContext?: OutlookCropContext;
}

export default function WeatherRiskList({
  asOf,
  prominent,
  quiet,
  unrated,
  cropContext
}: WeatherRiskListProps): JSX.Element {
  return (
    <OutlookEntryGroups
      prominent={prominent}
      quiet={quiet}
      unrated={unrated}
      singleColumn
      labels={{
        list: t('anomalyOutlook.weatherRisks.list.label'),
        allQuiet: t('anomalyOutlook.weatherRisks.list.allQuiet'),
        quietGroup: t('anomalyOutlook.weatherRisks.list.quietGroup', {
          count: quiet.length
        }),
        quietList: t('anomalyOutlook.weatherRisks.list.quietLabel'),
        unratedList: t('anomalyOutlook.weatherRisks.list.unratedLabel')
      }}
      renderCard={(entry) => (
        <WeatherRiskCard entry={entry} asOf={asOf} cropContext={cropContext} />
      )}
    />
  );
}
