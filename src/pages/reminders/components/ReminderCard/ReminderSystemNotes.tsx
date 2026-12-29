import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import {
  pestLabel,
  reminderCauseText,
  reminderDeferralText,
  reminderResolutionText
} from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';
import ReminderAnomalyLink from './ReminderAnomalyLink';

export interface ReminderSystemNotesProps {
  readonly view: ReminderView;
  readonly today: string;
  readonly anomaly?: AnomalySummary;
}

export default function ReminderSystemNotes({
  view,
  today,
  anomaly
}: ReminderSystemNotesProps) {
  const pest = pestLabel(view.anomalySlug, anomaly?.name);
  const causeText = reminderCauseText(view.cause, pest);
  const deferralText = reminderDeferralText(view.deferral, today);
  const resolutionText = reminderResolutionText(view.resolutionCode);

  if (!causeText && !deferralText && !resolutionText && !view.anomalySlug) {
    return null;
  }

  return (
    <div>
      {causeText && <p>{causeText}</p>}
      {view.anomalySlug && (
        <p>
          <ReminderAnomalyLink slug={view.anomalySlug} anomaly={anomaly} />
        </p>
      )}
      {deferralText && <p>{deferralText}</p>}
      {resolutionText && <p>{resolutionText}</p>}
    </div>
  );
}
