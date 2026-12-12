import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { ThreatenedCropItemView } from './threatenedCropsView';

export interface OutlookCropLabelProps {
  readonly crop: ThreatenedCropItemView;
}

export default function OutlookCropLabel({
  crop
}: OutlookCropLabelProps): JSX.Element {
  return (
    <>
      <span className="outlook-affected-crops__crop-name">
        {crop.plantName}
      </span>
      {crop.count > 1 && (
        <span className="outlook-affected-crops__crop-count">
          {t('anomalyOutlook.affectedCrops.instances', { count: crop.count })}
        </span>
      )}
    </>
  );
}
