import { useId, type JSX } from 'react';

import type { CropFieldLock } from '../../../../components/beds/layout/CropDetailsCard/cropFieldLock';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/plantingConfirmation';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import { formatCalendarDay } from '../../../../shared/utils/calendarDay';
import {
  plantingRange,
  type PlantingRange,
  type PlantingToConfirm
} from '../hooks/plantingsToConfirm';

import './plantingConfirmation.css';

interface PlantingConfirmationProps {
  readonly plantings: readonly PlantingToConfirm[];
  readonly today: string;
  readonly planLock?: CropFieldLock;
  readonly hasUnsavedChanges: boolean;
  readonly isConfirming: boolean;
  readonly onConfirm: (plantings: readonly PlantingToConfirm[]) => void;
}

function daysText({ from, to }: PlantingRange, today: string): string {
  const first = formatCalendarDay(from, today);
  return from === to
    ? first
    : t('plantingConfirmation.several_days', {
        first,
        last: formatCalendarDay(to, today)
      });
}

function summaryText(count: number, days: string): string {
  return count === 1
    ? t('plantingConfirmation.to_log_one', { days })
    : t('plantingConfirmation.to_log', { count, days });
}

export default function PlantingConfirmation({
  plantings,
  today,
  planLock,
  hasUnsavedChanges,
  isConfirming,
  onConfirm
}: PlantingConfirmationProps): JSX.Element | null {
  const summaryId = useId();
  const reasonId = useId();
  const range = plantingRange(plantings);
  if (!range) return null;

  const changesReason = hasUnsavedChanges
    ? t('plantingConfirmation.unsaved_changes')
    : undefined;
  const blockReason = planLock?.reason ?? changesReason;

  return (
    <div className="planting-confirmation">
      <p id={summaryId} className="planting-confirmation__summary">
        {summaryText(plantings.length, daysText(range, today))}
      </p>
      <LockableActionButton
        variant="secondary"
        isBlocked={blockReason !== undefined || isConfirming}
        aria-describedby={blockReason ? `${summaryId} ${reasonId}` : summaryId}
        onClick={() => onConfirm(plantings)}
      >
        {t('plantingConfirmation.action')}
      </LockableActionButton>
      {blockReason && (
        <p id={reasonId} className="planting-confirmation__reason">
          {blockReason}
        </p>
      )}
    </div>
  );
}
