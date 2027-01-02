import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import type { CompletionGarden } from '../../hooks/useHarvestSpecies';
import type { ReminderCompletionControls } from '../../hooks/useReminderCompletion';
import ReminderCompletionDialog from './ReminderCompletionDialog';
import ReminderPlanDialog from './ReminderPlanDialog';
import ReminderUndoDialog from './ReminderUndoDialog';

export interface ReminderCompletionDialogsProps {
  readonly completion: ReminderCompletionControls;
  readonly garden: CompletionGarden;
  readonly anomaliesBySlug: ReadonlyMap<string, AnomalySummary>;
  readonly today: string;
}

export default function ReminderCompletionDialogs({
  completion,
  garden,
  anomaliesBySlug,
  today
}: ReminderCompletionDialogsProps) {
  const { formTarget, planTarget, undoTarget, isSending, closeDialog } =
    completion;
  return (
    <>
      {formTarget && (
        <ReminderCompletionDialog
          key={formTarget.view.id}
          target={formTarget}
          garden={garden}
          anomaly={
            formTarget.view.anomalySlug
              ? anomaliesBySlug.get(formTarget.view.anomalySlug)
              : undefined
          }
          today={today}
          isSending={isSending}
          onSubmit={(request) => void completion.submitForm(request)}
          onClose={closeDialog}
        />
      )}
      {planTarget && (
        <ReminderPlanDialog
          view={planTarget.view}
          isSending={isSending}
          onDone={() => void completion.confirmDoneOnPlan()}
          onClose={closeDialog}
        />
      )}
      {undoTarget && (
        <ReminderUndoDialog
          isSending={isSending}
          onConfirm={() => void completion.confirmUndo()}
          onClose={closeDialog}
        />
      )}
    </>
  );
}
