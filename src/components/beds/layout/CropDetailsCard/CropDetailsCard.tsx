import { useEffect, useId, useRef, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import CropDayField from '../CropDayField/CropDayField';
import BoughtSeedlingFields, {
  type CropSeedlingControl
} from './BoughtSeedlingFields';
import type { CropArrivalSummary } from './cropArrivalSummary';
import CropArrivalText from './CropArrivalText';
import { cropCountText } from './cropCountText';
import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus,
  type CropFieldControl,
  type CropTextControl
} from './cropDetailsTypes';
import CropSeedLotField, { type CropSeedLotControl } from './CropSeedLotField';
import CropTextFields from './CropTextFields';
import { useErrorFocus } from './useErrorFocus';

import './cropDetailsCard.css';

export interface CropDetailsCardProps {
  readonly cropCount: number;
  readonly status: CropDetailsStatus;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly arrival: CropArrivalSummary | null;
  readonly sowingDay: CropFieldControl;
  readonly seedling: CropSeedlingControl;
  readonly seedLot: CropSeedLotControl;
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly today: string;
  readonly isSaving: boolean;
  readonly canApply: boolean;
  readonly onApply: () => void;
  readonly onClose?: () => void;
}

interface FieldsProps extends Pick<
  CropDetailsCardProps,
  | 'arrival'
  | 'sowingDay'
  | 'seedling'
  | 'seedLot'
  | 'variety'
  | 'notes'
  | 'today'
  | 'isSaving'
  | 'canApply'
  | 'onApply'
> {
  readonly isLoading: boolean;
}

function CropDetailsFields({
  arrival,
  sowingDay,
  seedling,
  seedLot,
  variety,
  notes,
  today,
  isSaving,
  isLoading,
  canApply,
  onApply
}: FieldsProps): JSX.Element {
  const { value, isMixed, error, onChange } = sowingDay;
  const dayRef = useErrorFocus<HTMLInputElement>(error);

  const lockReason = lockReasonOf(isSaving, isLoading);
  const isLocked = lockReason !== undefined;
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
        hint={lockReason ?? mixedHint}
        error={error?.message}
        disabled={isLocked}
        onChange={onChange}
      />
      {!arrival?.isEveryCropReceived && (
        <>
          <BoughtSeedlingFields
            seedling={seedling}
            today={today}
            lockReason={lockReason}
          />
          <CropSeedLotField
            seedLot={seedLot}
            today={today}
            lockReason={lockReason}
          />
        </>
      )}
      <CropTextFields variety={variety} notes={notes} lockReason={lockReason} />
      {isLoading && <Spinner labelKey="cropDetails.loading" />}
      <Button
        variant="primary"
        disabled={isLocked || !canApply}
        onClick={onApply}
      >
        {t('cropDetails.apply')}
      </Button>
    </>
  );
}

function lockReasonOf(
  isSaving: boolean,
  isLoading: boolean
): string | undefined {
  if (isSaving) return t('cropDetails.saving');
  return isLoading ? t('cropDetails.loading') : undefined;
}

export default function CropDetailsCard({
  cropCount,
  status,
  error,
  onRetry,
  onClose,
  ...fields
}: CropDetailsCardProps): JSX.Element {
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isInClosablePanel = onClose !== undefined;
  useEffect(() => {
    if (isInClosablePanel) titleRef.current?.focus();
  }, [isInClosablePanel]);

  return (
    <section className="crop-details-card" aria-labelledby={titleId}>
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
      {status === CROP_DETAILS_STATUSES.error ? (
        <>
          <p className="crop-details-card__error">{t('cropDetails.error')}</p>
          <ErrorResponse error={error} onRetry={onRetry} />
        </>
      ) : (
        <CropDetailsFields
          {...fields}
          isLoading={status === CROP_DETAILS_STATUSES.loading}
        />
      )}
    </section>
  );
}
