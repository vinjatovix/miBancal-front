import Icon from '../../../../shared/components/Icon/Icon';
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
    <div className="reminder-card__system">
      {causeText && (
        <p className="reminder-card__line reminder-card__cause">{causeText}</p>
      )}
      {view.anomalySlug && (
        <p className="reminder-card__line reminder-card__anomaly">
          <ReminderAnomalyLink slug={view.anomalySlug} anomaly={anomaly} />
        </p>
      )}
      {deferralText && (
        <p className="reminder-card__line reminder-card__deferral">
          <Icon
            name="water_drop"
            decorative
            className="reminder-card__line-icon"
          />
          {deferralText}
        </p>
      )}
      {resolutionText && (
        <p className="reminder-card__line reminder-card__resolution">
          {resolutionText}
        </p>
      )}
    </div>
  );
}
