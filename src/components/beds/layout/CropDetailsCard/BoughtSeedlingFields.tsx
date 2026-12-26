import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Checkbox from '../../../../shared/components/Checkbox/Checkbox';
import CropDayField from '../CropDayField/CropDayField';
import type { CropFieldControl, CropFlagControl } from './cropDetailsTypes';
import { useErrorFocus } from './useErrorFocus';

export interface CropSeedlingControl {
  readonly mark: CropFlagControl;
  readonly showsData: boolean;
  readonly plantedDay: CropFieldControl;
  readonly estimated: CropFlagControl;
  readonly removesLot: boolean;
  readonly blockReason: string | undefined;
}

interface BoughtSeedlingFieldsProps {
  readonly seedling: CropSeedlingControl;
  readonly today: string;
  readonly lockReason: string | undefined;
}

function valueHint({
  isMixed
}: Pick<CropFlagControl, 'isMixed'>): string | undefined {
  return isMixed ? t('cropDetails.mixed') : undefined;
}

export default function BoughtSeedlingFields({
  seedling: { mark, showsData, plantedDay, estimated, removesLot, blockReason },
  today,
  lockReason
}: BoughtSeedlingFieldsProps): JSX.Element {
  const dayRef = useErrorFocus<HTMLInputElement>(plantedDay.error);
  const markReason = lockReason ?? blockReason;
  const isLocked = lockReason !== undefined;

  return (
    <>
      <div className="crop-details-card__seedling">
        <Checkbox
          label={t('cropDetails.seedling.label')}
          checked={mark.isChecked}
          indeterminate={mark.isMixed}
          hint={markReason ?? valueHint(mark)}
          disabled={markReason !== undefined}
          onChange={mark.onChange}
        />
        {!isLocked && (
          <output className="crop-details-card__lot-notice">
            {removesLot && t('cropDetails.seedling.removes_lot')}
          </output>
        )}
      </div>
      {showsData && (
        <>
          <CropDayField
            inputRef={dayRef}
            label={t('cropDetails.plantedDay.label')}
            day={plantedDay.value}
            today={today}
            plannedNotice={(day) =>
              t('cropDetails.plantedDay.planned', { day })
            }
            hint={lockReason ?? valueHint(plantedDay)}
            error={plantedDay.error?.message}
            disabled={isLocked}
            onChange={plantedDay.onChange}
          />
          <Checkbox
            label={t('cropDetails.seedling.estimated')}
            checked={estimated.isChecked}
            indeterminate={estimated.isMixed}
            hint={lockReason ?? valueHint(estimated)}
            disabled={isLocked}
            onChange={estimated.onChange}
          />
        </>
      )}
    </>
  );
}
