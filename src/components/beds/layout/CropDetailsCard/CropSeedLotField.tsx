import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import '../../../../i18n/messages/seeds';
import Button from '../../../../shared/components/Button/Button';
import FieldFrame from '../../../../shared/components/FieldFrame/FieldFrame';
import Select, {
  type SelectOption
} from '../../../../shared/components/Select/Select';
import {
  seedLotExpiryText,
  seedLotOptions
} from '../../../../shared/utils/seedLot/seedLotPresentation';
import type { SeedLot } from '../../../../types/SeedLot/SeedLot';
import type { CropFieldControl } from './cropDetailsTypes';
import { controlLockOf, type CropFieldLock } from './cropFieldLock';

const NO_LOT = '';
const SEVERAL_LOTS = 'several-lots';
const UNKNOWN_LOT_OPTIONS: readonly SelectOption[] = [
  { value: NO_LOT, label: '' }
];

export interface CropSeedLotControl extends Omit<CropFieldControl, 'error'> {
  readonly blockReason: string | undefined;
  readonly lots: readonly SeedLot[] | undefined;
  readonly hasLotsError: boolean;
  readonly onRetryLots: () => void;
}

interface CropSeedLotFieldProps {
  readonly seedLot: CropSeedLotControl;
  readonly today: string;
  readonly lock: CropFieldLock | undefined;
}

function currentLotOption({
  value,
  isMixed,
  lots
}: CropSeedLotControl): readonly SelectOption[] {
  if (isMixed) {
    return [
      { value: SEVERAL_LOTS, label: t('cropDetails.mixed'), disabled: true }
    ];
  }
  if (value === NO_LOT || lots?.some(({ id }) => id === value)) return [];
  return [{ value, label: t('seeds.sowing.lot_unavailable'), disabled: true }];
}

function lotOptions(
  seedLot: CropSeedLotControl,
  today: string
): readonly SelectOption[] {
  return [
    ...currentLotOption(seedLot),
    { value: NO_LOT, label: t('cropDetails.lot.none') },
    ...seedLotOptions(seedLot.lots ?? [], today)
  ];
}

function lotsHint(
  { value, isMixed, lots, hasLotsError }: CropSeedLotControl,
  today: string
): string | undefined {
  if (lots) {
    if (lots.length === 0) return t('seeds.sowing.lots_empty');
    return isMixed ? undefined : seedLotExpiryText(lots, value, today);
  }
  return hasLotsError ? undefined : t('seeds.sowing.lots_loading');
}

export default function CropSeedLotField({
  seedLot,
  today,
  lock
}: CropSeedLotFieldProps): JSX.Element {
  const { value, isMixed, blockReason, lots, hasLotsError } = seedLot;
  const { disabled, readOnly } = controlLockOf(lock);
  const reason = lock?.reason ?? blockReason;
  const isUnknown = !lots && (!blockReason || value !== NO_LOT);
  const hasError = !blockReason && !lots && hasLotsError;
  const selected = isMixed ? SEVERAL_LOTS : value;

  return (
    <div className="crop-details-card__field">
      <FieldFrame
        label={t('cropDetails.lot.label')}
        hint={reason ?? lotsHint(seedLot, today)}
        error={hasError ? t('seeds.sowing.lots_error') : undefined}
      >
        {({ id, 'aria-describedby': descriptionIds }) => (
          <Select
            id={id}
            aria-describedby={descriptionIds}
            options={
              isUnknown ? UNKNOWN_LOT_OPTIONS : lotOptions(seedLot, today)
            }
            value={isUnknown ? NO_LOT : selected}
            disabled={disabled || isUnknown || blockReason !== undefined}
            aria-disabled={readOnly || undefined}
            onChange={(event) => {
              if (!readOnly) seedLot.onChange(event.target.value);
            }}
          />
        )}
      </FieldFrame>
      {hasError && (
        <Button size="sm" onClick={seedLot.onRetryLots}>
          {t('seeds.sowing.lots_retry')}
        </Button>
      )}
    </div>
  );
}
