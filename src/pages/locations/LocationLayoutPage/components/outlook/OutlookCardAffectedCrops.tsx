import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { OutlookCrop } from '../../../../../types/Location/AnomalyOutlook';
import OutlookAffectedCropsSection from './OutlookAffectedCropsSection';
import {
  groupCropsByBed,
  type OutlookCropContext
} from './threatenedCropsView';

export interface OutlookCardAffectedCropsProps {
  readonly affectedCrops: readonly OutlookCrop[];
  readonly context: OutlookCropContext;
}

export default function OutlookCardAffectedCrops({
  affectedCrops,
  context
}: OutlookCardAffectedCropsProps): JSX.Element | null {
  const groups = groupCropsByBed(
    affectedCrops,
    context.bedsById,
    context.plantsById,
    context.filterBedId
  );

  if (groups.length > 0) {
    return <OutlookAffectedCropsSection groups={groups} />;
  }
  if (context.scope !== 'all') {
    return null;
  }
  return (
    <p className="outlook-card__no-threatened-crops">
      {context.filterBedId
        ? t('anomalyOutlook.affectedCrops.noCropsThreatenedInBed')
        : t('anomalyOutlook.affectedCrops.noLivingCropsThreatened')}
    </p>
  );
}
