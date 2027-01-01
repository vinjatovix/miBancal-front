import { useEffect, useId, useRef, type JSX, type ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import CropDayField from '../CropDayField/CropDayField';
import CropOriginFields, {
  type CropOriginControl
} from '../CropOriginFields/CropOriginFields';
import type { CropArrivalSummary } from './cropArrivalSummary';
import CropArrivalText from './CropArrivalText';
import CropDetailsAction from './CropDetailsAction';
import { cropCountText } from './cropCountText';
import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus,
  type CropFieldControl,
  type CropTextControl,
  type UndoFor
} from './cropDetailsTypes';
import CropSeedLotField, { type CropSeedLotControl } from './CropSeedLotField';
import { CARD_WITHOUT_DELETION } from './cardDeletionGuard';
import { controlLockOf, type CropFieldLock } from './cropFieldLock';
import CropTextFields from './CropTextFields';
import { useErrorFocus } from './useErrorFocus';
import { useUndoFromError } from './useUndoFromError';

import './cropDetailsCard.css';

export interface CropDetailsCardProps {
  readonly cropCount: number;
  readonly status: CropDetailsStatus;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly arrival: CropArrivalSummary | null;
  readonly sowingDay: CropFieldControl;
  readonly origin: CropOriginControl;
  readonly seedLot: CropSeedLotControl;
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly today: string;
  readonly planLock?: CropFieldLock;
  readonly action?: ReactNode;
  readonly onUndo: () => void;
  readonly onClose?: () => void;
}

interface FieldsProps extends Pick<
  CropDetailsCardProps,
  | 'arrival'
  | 'sowingDay'
  | 'origin'
  | 'seedLot'
  | 'variety'
  | 'notes'
  | 'today'
  | 'planLock'
> {
  readonly isLoading: boolean;
  readonly undoFor: UndoFor;
}

function loadingLock(): CropFieldLock {
  return { reason: t('cropDetails.loading'), keepsFocus: false };
}

function CropDetailsFields({
  arrival,
  sowingDay,
  origin,
  seedLot,
  variety,
  notes,
  today,
  planLock,
  isLoading,
  undoFor
}: FieldsProps): JSX.Element {
  const { value, isMixed, error, onChange } = sowingDay;
  const dayRef = useErrorFocus<HTMLInputElement>(error);

  const lock = planLock ?? (isLoading ? loadingLock() : undefined);
  const mixedHint = isMixed ? t('cropDetails.mixed') : undefined;

  return (
    <>
      {arrival && <CropArrivalText arrival={arrival} />}
      <CropDayField
        inputRef={dayRef}
        label={t('cropDetails.sowingDay.label')}
        day={value}
        today={today}
        plannedNotice={(day) => t('cropDetails.sowingDay.planned', { day })}
        hint={lock?.reason ?? mixedHint}
        error={error?.message}
        footer={undoFor(sowingDay)}
        {...controlLockOf(lock)}
        onChange={onChange}
      />
      {!arrival?.isEveryCropReceived && (
        <>
          <CropOriginFields
            origin={origin}
            today={today}
            lock={lock}
            undoFor={undoFor}
          />
          <CropSeedLotField seedLot={seedLot} today={today} lock={lock} />
        </>
      )}
      <CropTextFields
        variety={variety}
        notes={notes}
        lock={lock}
        undoFor={undoFor}
      />
      {isLoading && <Spinner labelKey="cropDetails.loading" />}
    </>
  );
}

export default function CropDetailsCard({
  cropCount,
  status,
  error,
  onRetry,
  action,
  onUndo,
  onClose,
  ...fields
}: CropDetailsCardProps): JSX.Element {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isInClosablePanel = onClose !== undefined;
  useEffect(() => {
    if (isInClosablePanel) titleRef.current?.focus();
  }, [isInClosablePanel]);

  const { sowingDay, origin, variety, notes } = fields;
  const invalidControl = [
    sowingDay,
    origin.plantedDay,
    origin.nursery,
    variety,
    notes
  ].find(({ error: fieldError }) => fieldError !== undefined);
  const { cardRef, buttonRef, undo } = useUndoFromError(
    invalidControl?.error,
    onUndo
  );
  const undoFor: UndoFor = (control) =>
    control === invalidControl && (
      <Button
        ref={buttonRef}
        size="sm"
        variant="secondary"
        className="crop-details-card__undo"
        aria-label={t('cropDetails.undo.label')}
        onClick={undo}
      >
        {t('cropDetails.undo.action')}
      </Button>
    );

  return (
    <section
      ref={cardRef}
      className="crop-details-card"
      aria-labelledby={titleId}
      {...CARD_WITHOUT_DELETION}
    >
      <header className="crop-details-card__header">
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          className="crop-details-card__title"
        >
          {t('cropDetails.title')}
        </h2>
        <span className="crop-details-card__count">
          {cropCountText(cropCount)}
        </span>
        {onClose && (
          <Button
            size="sm"
            icon="close"
            aria-label={t('common.modal.close')}
            onClick={onClose}
          />
        )}
      </header>
      <CropDetailsAction titleRef={titleRef}>{action}</CropDetailsAction>
      {status === CROP_DETAILS_STATUSES.error ? (
        <>
          <p className="crop-details-card__error">{t('cropDetails.error')}</p>
          <ErrorResponse error={error} onRetry={onRetry} />
        </>
      ) : (
        <CropDetailsFields
          {...fields}
          isLoading={status === CROP_DETAILS_STATUSES.loading}
          undoFor={undoFor}
        />
      )}
    </section>
  );
}
