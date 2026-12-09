import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import type { ReminderFieldError as FieldError } from '../../utils/reminderForm';
import ReminderFieldError from './ReminderFieldError';

export interface ReminderFixedPlants {
  readonly count: number;
  readonly text: string;
}

export interface ReminderFixedTargetProps {
  readonly target?: string;
  readonly bedName?: string;
  readonly plants?: ReminderFixedPlants;
  readonly note?: string;
  readonly error?: FieldError;
}

export default function ReminderFixedTarget({
  target,
  bedName,
  plants,
  note,
  error
}: ReminderFixedTargetProps) {
  const errorId = useId();
  return (
    <div className="reminder-form__field">
      <dl className="reminder-form__fixed">
        {target && (
          <div className="reminder-form__fixed-row">
            <dt>{t('reminder.form.target')}</dt>
            <dd>{target}</dd>
          </div>
        )}
        <div className="reminder-form__fixed-row">
          <dt>{t('reminder.form.bed')}</dt>
          <dd>{bedName ?? t('reminder.card.bedUnavailable')}</dd>
        </div>
        {plants && (
          <div className="reminder-form__fixed-row">
            <dt>
              {t(
                plants.count === 1
                  ? 'reminder.form.plant'
                  : 'reminder.form.plants'
              )}
            </dt>
            <dd>{plants.text}</dd>
          </div>
        )}
      </dl>
      {note && <p className="reminder-form__hint">{note}</p>}
      <ReminderFieldError id={errorId} field="cropKey" error={error} />
    </div>
  );
}
