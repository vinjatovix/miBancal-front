import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import type { CropsScopeState } from './outlookScopeView';

export type EmptyCropsScopeState = Exclude<CropsScopeState, 'threats'>;

interface EmptyStateTexts {
  readonly title: I18nKey;
  readonly description: I18nKey;
}

const EMPTY_STATE_TEXTS: Readonly<
  Record<EmptyCropsScopeState, EmptyStateTexts>
> = {
  noLivingCropsInLocation: {
    title: 'anomalyOutlook.emptyStates.noLivingCropsInLocation.title',
    description:
      'anomalyOutlook.emptyStates.noLivingCropsInLocation.description'
  },
  noLivingCropsInBed: {
    title: 'anomalyOutlook.emptyStates.noLivingCropsInBed.title',
    description: 'anomalyOutlook.emptyStates.noLivingCropsInBed.description'
  },
  noThreatsInScope: {
    title: 'anomalyOutlook.emptyStates.noThreatsInScope.title',
    description: 'anomalyOutlook.emptyStates.noThreatsInScope.description'
  }
};

export interface OutlookScopeEmptyStateProps {
  readonly state: EmptyCropsScopeState;
}

export default function OutlookScopeEmptyState({
  state
}: OutlookScopeEmptyStateProps): JSX.Element {
  const texts = EMPTY_STATE_TEXTS[state];
  return (
    <div className="outlook-empty-state">
      <h3 className="outlook-empty-state__title">{t(texts.title)}</h3>
      <p className="outlook-empty-state__desc">{t(texts.description)}</p>
    </div>
  );
}
