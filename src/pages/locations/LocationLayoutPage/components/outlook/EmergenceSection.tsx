import { useId, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { EmergenceOutlookView } from './emergenceOutlookView';
import EmergenceWindowList from './EmergenceWindowList';
import type { OutlookCropContext } from './threatenedCropsView';

export interface EmergenceSectionProps {
  readonly view: Extract<EmergenceOutlookView, { readonly kind: 'available' }>;
  readonly cropContext?: OutlookCropContext;
}

export default function EmergenceSection({
  view,
  cropContext
}: EmergenceSectionProps): JSX.Element {
  const titleId = useId();

  return (
    <section className="outlook-section" aria-labelledby={titleId}>
      <h3 id={titleId} className="outlook-section__title">
        {t('anomalyOutlook.sections.emergence.title')}
      </h3>
      {view.total === 0 ? (
        <p className="anomaly-outlook-panel__empty">
          {t('anomalyOutlook.list.empty')}
        </p>
      ) : (
        <EmergenceWindowList
          asOf={view.asOf}
          prominent={view.prominent}
          quiet={view.quiet}
          unrated={view.unrated}
          cropContext={cropContext}
        />
      )}
    </section>
  );
}
