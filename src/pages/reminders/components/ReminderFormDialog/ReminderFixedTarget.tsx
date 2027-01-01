import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  FieldError,
  FieldGroup,
  FieldHint
} from '../../../../shared/components/FieldFrame/FieldParts';

import './reminderFixedTarget.css';

export interface ReminderFixedPlants {
  readonly count: number;
  readonly text: string;
}

export interface ReminderFixedTargetProps {
  readonly target?: string;
  readonly bedName?: string;
  readonly plants?: ReminderFixedPlants;
  readonly note?: string;
  readonly error?: string;
}

export default function ReminderFixedTarget({
  target,
  bedName,
  plants,
  note,
  error
}: ReminderFixedTargetProps) {
  const hintId = useId();
  const errorId = useId();
  return (
    <FieldGroup density="compact">
      <dl className="reminder-fixed-target">
        {target && (
          <div className="reminder-fixed-target__row">
            <dt>{t('reminder.form.target')}</dt>
            <dd>{target}</dd>
          </div>
        )}
        <div className="reminder-fixed-target__row">
          <dt>{t('reminder.form.bed')}</dt>
          <dd>{bedName ?? t('reminder.card.bedUnavailable')}</dd>
        </div>
        {plants && (
          <div className="reminder-fixed-target__row">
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
      <FieldHint id={hintId}>{note}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </FieldGroup>
  );
}
