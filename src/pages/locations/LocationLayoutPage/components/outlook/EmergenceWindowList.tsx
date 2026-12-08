import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { EmergenceWindowView } from './emergenceOutlookView';
import EmergenceWindowCard from './EmergenceWindowCard';
import OutlookEntryGroups from './OutlookEntryGroups';
import type { OutlookCropContext } from './threatenedCropsView';

export interface EmergenceWindowListProps {
  readonly asOf: string;
  readonly prominent: readonly EmergenceWindowView[];
  readonly quiet: readonly EmergenceWindowView[];
  readonly unrated: readonly EmergenceWindowView[];
  readonly cropContext?: OutlookCropContext;
}

export default function EmergenceWindowList({
  asOf,
  prominent,
  quiet,
  unrated,
  cropContext
}: EmergenceWindowListProps): JSX.Element {
  return (
    <OutlookEntryGroups
      prominent={prominent}
      quiet={quiet}
      unrated={unrated}
      labels={{
        list: t('anomalyOutlook.list.label'),
        allQuiet: t('anomalyOutlook.list.allQuiet'),
        quietGroup: t('anomalyOutlook.list.quietGroup', {
          count: quiet.length
        }),
        quietList: t('anomalyOutlook.list.quietLabel'),
        unratedList: t('anomalyOutlook.list.unratedLabel')
      }}
      renderCard={(window) => (
        <EmergenceWindowCard
          window={window}
          asOf={asOf}
          cropContext={cropContext}
        />
      )}
    />
  );
}
