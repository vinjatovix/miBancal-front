import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/cropDetails';
import Checkbox from '../../../../shared/components/Checkbox/Checkbox';
import RadioField, {
  type RadioOption
} from '../../../../shared/components/RadioField/RadioField';
import {
  CROP_ORIGINS,
  type CropOrigin
} from '../../../../shared/utils/cropOrigin';
import type { CropOriginBlocks } from '../CropDetailsCard/cropDetailsBlocks';
import type {
  CropFieldControl,
  CropFlagControl,
  CropTextControl,
  UndoFor
} from '../CropDetailsCard/cropDetailsTypes';
import {
  controlLockOf,
  type CropFieldLock
} from '../CropDetailsCard/cropFieldLock';
import { useErrorFocus } from '../CropDetailsCard/useErrorFocus';
import CropDayField from '../CropDayField/CropDayField';
import CropNurseryField from './CropNurseryField';
import CropOriginNoticeList from './CropOriginNoticeList';
import type { CropOriginNotice, CropOriginNotices } from './cropOriginNotices';
import './cropOriginFields.css';

export interface CropOriginControl {
  readonly value: CropOrigin | null;
  readonly onChange: (origin: CropOrigin) => void;
  readonly hint: string | undefined;
  readonly blockReason: string | undefined;
  readonly optionBlocks: CropOriginBlocks;
  readonly notices: CropOriginNotices;
  readonly showsSeedling: boolean;
  readonly plantedDay: CropFieldControl;
  readonly estimated: CropFlagControl;
  readonly nursery: CropTextControl;
}

interface CropOriginFieldsProps {
  readonly origin: CropOriginControl;
  readonly today: string;
  readonly lock?: CropFieldLock;
  readonly undoFor?: UndoFor;
}

interface QuestionState {
  readonly isLocked: boolean;
  readonly isBlocked: boolean;
}

const ORIGIN_LABELS: Record<CropOrigin, I18nKey> = {
  [CROP_ORIGINS.seed]: 'cropDetails.origin.seed',
  [CROP_ORIGINS.boughtSeedling]: 'cropDetails.origin.boughtSeedling',
  [CROP_ORIGINS.other]: 'cropDetails.origin.other'
};

function mixedHint({
  isMixed
}: Pick<CropFlagControl, 'isMixed'>): string | undefined {
  return isMixed ? t('cropDetails.mixed') : undefined;
}

function noticeOf(
  notices: readonly CropOriginNotice[] | undefined
): JSX.Element | null {
  return notices ? <CropOriginNoticeList notices={notices} /> : null;
}

function originOptions(
  { optionBlocks, notices }: CropOriginControl,
  { isLocked, isBlocked }: QuestionState
): readonly RadioOption<CropOrigin>[] {
  return Object.values(CROP_ORIGINS).map((value) => {
    const block = optionBlocks[value];
    return {
      value,
      label: t(ORIGIN_LABELS[value]),
      hint: isLocked || isBlocked ? undefined : block,
      notice: isLocked ? undefined : noticeOf(notices[value]),
      disabled: isBlocked || block !== undefined
    };
  });
}

export default function CropOriginFields({
  origin,
  today,
  lock,
  undoFor
}: CropOriginFieldsProps): JSX.Element {
  const { plantedDay, estimated, nursery } = origin;
  const dayRef = useErrorFocus<HTMLInputElement>(plantedDay.error);
  const { disabled, readOnly } = controlLockOf(lock);

  return (
    <>
      <RadioField
        label={t('cropDetails.origin.label')}
        value={origin.value}
        options={originOptions(origin, {
          isLocked: lock !== undefined,
          isBlocked: disabled || origin.blockReason !== undefined
        })}
        hint={lock?.reason ?? origin.blockReason ?? origin.hint}
        readOnly={readOnly}
        onChange={origin.onChange}
      />
      {origin.showsSeedling && (
        <>
          <CropDayField
            inputRef={dayRef}
            label={t('cropDetails.plantedDay.label')}
            day={plantedDay.value}
            today={today}
            plannedNotice={(day) =>
              t('cropDetails.plantedDay.planned', { day })
            }
            hint={lock?.reason ?? mixedHint(plantedDay)}
            error={plantedDay.error?.message}
            footer={undoFor?.(plantedDay)}
            disabled={disabled}
            readOnly={readOnly}
            onChange={plantedDay.onChange}
          />
          <Checkbox
            label={t('cropDetails.seedling.estimated')}
            checked={estimated.isChecked}
            indeterminate={estimated.isMixed}
            hint={lock?.reason ?? mixedHint(estimated)}
            disabled={disabled}
            readOnly={readOnly}
            onChange={estimated.onChange}
          />
          <CropNurseryField nursery={nursery} lock={lock} undoFor={undoFor} />
        </>
      )}
    </>
  );
}
