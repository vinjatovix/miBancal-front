import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import OutlookCropLabel from './OutlookCropLabel';
import {
  distinctWarnings,
  type BedCropsGroupView
} from './threatenedCropsView';
import './outlookAffectedCropsSection.css';

export interface OutlookAffectedCropsSectionProps {
  readonly groups: readonly BedCropsGroupView[];
}

function BedCropsGroup({
  group
}: {
  readonly group: BedCropsGroupView;
}): JSX.Element {
  return (
    <li className="outlook-affected-crops__bed-item">
      <span className="outlook-affected-crops__bed-name">{group.bedName}</span>
      <ul className="outlook-affected-crops__crops">
        {group.crops.map((crop) => (
          <li key={crop.plantId} className="outlook-affected-crops__crop-item">
            <OutlookCropLabel crop={crop} />
            {crop.warnings.map((warning) => (
              <span
                key={warning.code}
                className="outlook-affected-crops__warning"
              >
                {warning.label}
              </span>
            ))}
          </li>
        ))}
      </ul>
      {distinctWarnings(group.crops).map((warning) => (
        <p key={warning.code} className="outlook-affected-crops__warning-note">
          {warning.description}
        </p>
      ))}
    </li>
  );
}

export default function OutlookAffectedCropsSection({
  groups
}: OutlookAffectedCropsSectionProps): JSX.Element | null {
  if (groups.length === 0) {
    return null;
  }

  return (
    <div className="outlook-affected-crops">
      <h4 className="outlook-affected-crops__title">
        {t('anomalyOutlook.affectedCrops.title')}
      </h4>
      <ul
        className="outlook-affected-crops__beds"
        aria-label={t('anomalyOutlook.affectedCrops.title')}
      >
        {groups.map((group) => (
          <BedCropsGroup key={group.bedId} group={group} />
        ))}
      </ul>
    </div>
  );
}
