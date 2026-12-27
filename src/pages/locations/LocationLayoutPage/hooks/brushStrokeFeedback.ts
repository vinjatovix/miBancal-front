import type { PermissiveBrushEvaluationResult } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { t } from '../../../../i18n/core/t';
import { placedMessage } from './seedbedBrushStroke';

interface StrokeAnnouncers {
  readonly onAnnounceSuccess: (message: string) => void;
  readonly onAnnounceWarning: (message: string) => void;
}

export function announceStrokeResult(
  {
    plantedCount,
    omittedCount
  }: Pick<PermissiveBrushEvaluationResult, 'plantedCount' | 'omittedCount'>,
  total: number,
  { onAnnounceSuccess, onAnnounceWarning }: StrokeAnnouncers
): void {
  if (plantedCount === 0) {
    onAnnounceWarning(t('bed.placement.brush_result_none'));
    return;
  }
  if (omittedCount === 0) {
    onAnnounceSuccess(placedMessage(plantedCount));
    return;
  }
  onAnnounceWarning(
    t('bed.placement.brush_result_summary', {
      planted: String(plantedCount),
      total: String(total),
      omitted: String(omittedCount)
    })
  );
}
