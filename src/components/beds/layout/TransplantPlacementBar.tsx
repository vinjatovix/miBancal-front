import { useEffect, useId, useRef, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/transplant';
import type { TransplantConflict } from '../../../pages/locations/LocationLayoutPage/hooks/transplantDistribution';

import './transplantPlacementBar.css';

export interface TransplantPlacementBarCrop {
  readonly id: string;
  readonly name: string;
}

export interface TransplantPlacementBarConflict extends TransplantPlacementBarCrop {
  readonly kind: TransplantConflict;
}

export interface TransplantPlacementBarProps {
  readonly bedName: string;
  readonly pending: readonly TransplantPlacementBarCrop[];
  readonly conflicts: readonly TransplantPlacementBarConflict[];
  readonly isSubmitting?: boolean;
  readonly failureMessage?: string | null;
  readonly onChangeDestination: () => void;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

function confirmBlockedReason(
  pending: number,
  conflicts: number
): string | undefined {
  if (pending > 0) return t('transplant.placing.confirm_pending');
  if (conflicts > 0) return t('transplant.placing.confirm_conflicts');
  return undefined;
}

function remainingText(pending: number): string {
  if (pending === 0) return t('transplant.placing.all_placed');
  return pending === 1
    ? t('transplant.placing.remaining_one')
    : t('transplant.placing.remaining', { count: pending });
}

function conflictText(conflict: TransplantPlacementBarConflict): string {
  return conflict.kind === 'collision'
    ? t('transplant.placing.collision', { plant: conflict.name })
    : t('transplant.placing.out_of_bounds', { plant: conflict.name });
}

function CropLists({
  pending,
  conflicts
}: Pick<TransplantPlacementBarProps, 'pending' | 'conflicts'>) {
  return (
    <>
      {pending.length > 0 && (
        <ul
          className="transplant-placement-bar__list"
          aria-label={t('transplant.placing.pending_list')}
        >
          {pending.map((crop) => (
            <li key={crop.id}>{crop.name}</li>
          ))}
        </ul>
      )}
      {conflicts.length > 0 && (
        <ul
          className="transplant-placement-bar__list transplant-placement-bar__list--conflicts"
          aria-label={t('transplant.placing.conflicts_list')}
        >
          {conflicts.map((conflict) => (
            <li key={conflict.id}>{conflictText(conflict)}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function TransplantPlacementBar({
  bedName,
  pending,
  conflicts,
  isSubmitting = false,
  failureMessage = null,
  onChangeDestination,
  onCancel,
  onConfirm
}: TransplantPlacementBarProps): JSX.Element {
  const barRef = useRef<HTMLDivElement>(null);
  const reasonId = useId();
  const blockedReason = confirmBlockedReason(pending.length, conflicts.length);

  useEffect(() => {
    barRef.current?.focus();
  }, []);

  return (
    <div
      ref={barRef}
      role="toolbar"
      tabIndex={-1}
      aria-label={t('transplant.placing.toolbar', { bed: bedName })}
      className="transplant-placement-bar"
    >
      <p className="transplant-placement-bar__status" aria-live="polite">
        {remainingText(pending.length)}
      </p>
      <p className="transplant-placement-bar__hint">
        {t('transplant.placing.hint', { bed: bedName })}
      </p>
      <CropLists pending={pending} conflicts={conflicts} />
      {failureMessage && (
        <p role="alert" className="transplant-placement-bar__failure">
          {failureMessage}
        </p>
      )}
      <div className="transplant-placement-bar__actions">
        <button
          type="button"
          className="transplant-placement-bar__button"
          disabled={isSubmitting}
          onClick={onChangeDestination}
        >
          {t('transplant.placing.change_destination')}
        </button>
        <button
          type="button"
          className="transplant-placement-bar__button"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          {t('transplant.placing.cancel')}
        </button>
        <button
          type="button"
          className="transplant-placement-bar__button transplant-placement-bar__button--primary"
          disabled={isSubmitting}
          aria-disabled={blockedReason ? true : undefined}
          aria-describedby={blockedReason ? reasonId : undefined}
          title={blockedReason}
          onClick={blockedReason ? undefined : onConfirm}
        >
          {t('transplant.placing.confirm')}
        </button>
        {blockedReason && (
          <span id={reasonId} className="sr-only">
            {blockedReason}
          </span>
        )}
      </div>
    </div>
  );
}
