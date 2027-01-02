import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import type { PlacingView } from '../hooks/touch/usePlacingBatch';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import type { SowingView } from '../hooks/touch/useTouchSowing';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import SowingHoleBarContainer, {
  type SowingHoleBarContainerProps
} from './SowingHoleBarContainer';
import TouchPlacingBar from './TouchPlacingBar';
import TransplantPlacementBarContainer from './TransplantPlacementBarContainer';

export interface TouchPlacingHeaderProps {
  readonly touch: Pick<TouchPlan, 'placing' | 'sowing' | 'sowsHoles'>;
  readonly placement: SowingHoleBarContainerProps['placement'];
  readonly transplant: LayoutTransplant;
}

function batchTitle({ placed, remaining, bedName }: PlacingView): string {
  const values = { count: String(remaining), bed: bedName };
  if (placed === 0) {
    return remaining === 1
      ? t('touchPlan.placing.pending_one', values)
      : t('touchPlan.placing.pending', values);
  }
  return remaining === 1
    ? t('touchPlan.placing.missing_one', values)
    : t('touchPlan.placing.missing', values);
}

function sowingTitle({
  plantName,
  bedName,
  placed,
  isRow
}: SowingView): string {
  if (placed === 1)
    return t('touchPlan.sowing.placed_one', { plant: plantName });
  if (placed > 1) {
    return t('touchPlan.sowing.placed', {
      plant: plantName,
      count: String(placed)
    });
  }
  if (bedName === null)
    return t('touchPlan.sowing.start', { plant: plantName });
  const values = { plant: plantName, bed: bedName };
  return isRow
    ? t('touchPlan.sowing.start_row', values)
    : t('touchPlan.sowing.start_in', values);
}

export default function TouchPlacingHeader({
  touch: { placing, sowing, sowsHoles },
  placement,
  transplant
}: TouchPlacingHeaderProps): JSX.Element {
  if (placing.view) {
    return (
      <TouchPlacingBar
        title={batchTitle(placing.view)}
        details={placing.view.plantNames.join(', ')}
        hasPlaced={placing.view.placed > 0}
        onFinish={placing.finish}
      />
    );
  }
  if (sowing.view) {
    return (
      <TouchPlacingBar
        title={sowingTitle(sowing.view)}
        details={sowing.view.summary}
        hasPlaced={sowing.view.placed > 0}
        onFinish={sowing.finish}
      >
        {sowsHoles && <SowingHoleBarContainer placement={placement} />}
      </TouchPlacingBar>
    );
  }
  return <TransplantPlacementBarContainer transplant={transplant} />;
}
