import { t } from '../../../i18n/core/t';
import { plannedHoleDayOf } from '../../../shared/utils/plannedCrop';
import type { HoleMark } from '../../../shared/utils/sowingHole/holeMarks';
import { withPlannedDay } from './cropNodeStatus';

export function buildHoleMarkLabel(mark: HoleMark, today: string): string {
  return withPlannedDay(
    t('seeds.sowing.mark_aria_label', { count: String(mark.count) }),
    plannedHoleDayOf(mark.crops, today),
    today
  );
}
