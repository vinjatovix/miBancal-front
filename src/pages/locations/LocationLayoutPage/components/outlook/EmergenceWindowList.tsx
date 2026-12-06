import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { EmergenceWindowView } from './emergenceOutlookView';
import EmergenceWindowCard from './EmergenceWindowCard';
import OutlookDisclosure from './OutlookDisclosure';

export interface EmergenceWindowListProps {
  readonly asOf: string;
  readonly prominent: readonly EmergenceWindowView[];
  readonly quiet: readonly EmergenceWindowView[];
  readonly unrated: readonly EmergenceWindowView[];
}

interface WindowCardsProps {
  readonly label: string;
  readonly windows: readonly EmergenceWindowView[];
  readonly asOf: string;
}

function WindowCards({ label, windows, asOf }: WindowCardsProps): JSX.Element {
  return (
    <ul className="outlook-list__cards" aria-label={label}>
      {windows.map((window) => (
        <EmergenceWindowCard key={window.slug} window={window} asOf={asOf} />
      ))}
    </ul>
  );
}

export default function EmergenceWindowList({
  asOf,
  prominent,
  quiet,
  unrated
}: EmergenceWindowListProps): JSX.Element {
  const allQuiet = prominent.length === 0 && unrated.length === 0;

  return (
    <div className="outlook-list">
      {prominent.length > 0 && (
        <WindowCards
          label={t('anomalyOutlook.list.label')}
          windows={prominent}
          asOf={asOf}
        />
      )}
      {allQuiet && (
        <p className="outlook-list__notice">
          {t('anomalyOutlook.list.allQuiet')}
        </p>
      )}
      {quiet.length > 0 && (
        <OutlookDisclosure
          label={t('anomalyOutlook.list.quietGroup', { count: quiet.length })}
        >
          <WindowCards
            label={t('anomalyOutlook.list.quietLabel')}
            windows={quiet}
            asOf={asOf}
          />
        </OutlookDisclosure>
      )}
      {unrated.length > 0 && (
        <WindowCards
          label={t('anomalyOutlook.list.unratedLabel')}
          windows={unrated}
          asOf={asOf}
        />
      )}
    </div>
  );
}
