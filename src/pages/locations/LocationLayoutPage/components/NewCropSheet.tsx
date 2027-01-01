import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/beds';
import '../../../../i18n/messages/cropDetails';
import '../../../../i18n/messages/touchPlan';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import NewCropFields from './NewCropFields';
import SowingHoleBarContainer from './SowingHoleBarContainer';

import './touchPlan.css';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

export interface NewCropSheetProps {
  readonly placement: Placement;
  readonly showsSeeds: boolean;
  readonly onChangePlant: () => void;
  readonly onPlace: () => void;
}

function placeBlockReason(
  { sowingDay, origin, holeSowing }: Placement,
  showsSeeds: boolean
): string | undefined {
  if (sowingDay.isMissing) return t('cropDetails.sowingDay.required');
  if (origin.blockReason) return origin.blockReason;
  if (!showsSeeds) return undefined;
  if (holeSowing.isLoading) return t('seeds.sowing.calculating');
  return holeSowing.isValid
    ? undefined
    : t('seeds.sowing.seeds_per_hole_invalid');
}

export default function NewCropSheet({
  placement,
  showsSeeds,
  onChangePlant,
  onPlace
}: NewCropSheetProps): JSX.Element {
  const { activePlantName } = placement;
  const reasonId = useId();
  const reason = placeBlockReason(placement, showsSeeds);
  return (
    <>
      <div className="touch-new-crop__header">
        <h2 className="touch-plan-sheet__title">{activePlantName}</h2>
        <LockableActionButton
          variant="neutral"
          size="sm"
          onClick={onChangePlant}
        >
          {t('touchPlan.sowing.change_plant')}
        </LockableActionButton>
      </div>
      <NewCropFields placement={placement} />
      {showsSeeds && <SowingHoleBarContainer placement={placement} />}
      <div className="touch-plan-sheet__place">
        {reason && (
          <p id={reasonId} className="touch-new-crop__reason">
            {reason}
          </p>
        )}
        <LockableActionButton
          variant="primary"
          isBlocked={reason !== undefined}
          aria-describedby={reason ? reasonId : undefined}
          onClick={onPlace}
        >
          {t('bed.placement.placing_active_short', {
            name: activePlantName ?? ''
          })}
        </LockableActionButton>
      </div>
    </>
  );
}
