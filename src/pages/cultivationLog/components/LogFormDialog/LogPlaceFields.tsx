import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { LogScope } from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import { logBedOptionLabel } from '../../utils/cultivationLogTexts';
import type { LogFormValues } from '../../utils/logForm';
import { logFieldErrorText } from '../../utils/logFormTexts';
import type { LogFormErrors } from '../../utils/validateLogForm';
import LogCropPicker from '../LogCropPicker/LogCropPicker';
import LogFieldError from './LogFieldError';
import LogFieldLoadError from './LogFieldLoadError';

export interface LogPlaceFieldsProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly garden: LogGarden;
  readonly today: string;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

const SCOPES: readonly {
  readonly scope: LogScope;
  readonly key: 'scopeBed' | 'scopeInstance';
}[] = [
  { scope: 'bed', key: 'scopeBed' },
  { scope: 'instance', key: 'scopeInstance' }
];

export default function LogPlaceFields({
  values,
  errors,
  garden,
  today,
  onChange
}: LogPlaceFieldsProps) {
  const bedId = useId();
  const bedErrorId = useId();
  const isLoadingBeds = garden.status === 'loading';
  const ofBed = <T extends { readonly bedId: string }>(groups: readonly T[]) =>
    groups.filter((group) => group.bedId === values.bedId);
  const activeGroups = ofBed(garden.activeGroups);
  const retiredGroups = ofBed(garden.retiredGroups);
  const wantsCrop = values.scope === 'instance';
  const hasNoCrops =
    wantsCrop &&
    values.bedId !== '' &&
    !garden.isHistoryLoading &&
    !garden.historyError &&
    activeGroups.length + retiredGroups.length === 0;

  return (
    <>
      <fieldset className="log-form__scope">
        <legend className="log-form__label">
          {t('cultivationLog.form.scope')}
        </legend>
        {SCOPES.map(({ scope, key }) => (
          <label key={scope} className="log-form__option">
            <input
              type="radio"
              name="log-scope"
              value={scope}
              checked={values.scope === scope}
              onChange={() => onChange({ scope })}
            />
            {t(`cultivationLog.form.${key}`)}
          </label>
        ))}
      </fieldset>
      <div className="log-form__field">
        <label htmlFor={bedId} className="log-form__label">
          {t('cultivationLog.picker.bed')}
        </label>
        <Select
          id={bedId}
          value={values.bedId}
          disabled={isLoadingBeds}
          placeholder={t(
            isLoadingBeds
              ? 'cultivationLog.entry.loading'
              : 'cultivationLog.picker.choose'
          )}
          options={garden.beds.map((bed) => ({
            value: bed.id,
            label: logBedOptionLabel(bed)
          }))}
          isInvalid={errors.bedId !== undefined}
          aria-describedby={describedBy(errors.bedId && bedErrorId)}
          onChange={(event) => onChange({ bedId: event.target.value })}
        />
        <LogFieldError
          id={bedErrorId}
          field="bedId"
          error={errors.bedId}
          today={today}
        />
        {garden.status === 'error' && (
          <LogFieldLoadError
            text={t('cultivationLog.loadErrors.beds')}
            onRetry={garden.retryBeds}
          />
        )}
        {Boolean(garden.sharedError) && (
          <LogFieldLoadError
            text={t('journal.sharing.loadError')}
            onRetry={garden.retryShared}
          />
        )}
      </div>
      {hasNoCrops && (
        <div className="log-form__notice">
          <p className="log-form__hint">{t('cultivationLog.form.noCrops')}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChange({ scope: 'bed' })}
          >
            {t('cultivationLog.form.recordForBed')}
          </Button>
        </div>
      )}
      {wantsCrop && !hasNoCrops && (
        <LogCropPicker
          activeGroups={activeGroups}
          retiredGroups={retiredGroups}
          value={values.plantInstanceId}
          today={today}
          placeholder={t('cultivationLog.picker.choose')}
          isLoading={garden.isHistoryLoading && values.bedId !== ''}
          error={
            errors.plantInstanceId &&
            logFieldErrorText('plantInstanceId', errors.plantInstanceId, today)
          }
          onChange={(plantInstanceId) => onChange({ plantInstanceId })}
        />
      )}
      {wantsCrop && Boolean(garden.historyError) && (
        <LogFieldLoadError
          text={t('cultivationLog.loadErrors.history')}
          onRetry={garden.retryHistory}
        />
      )}
    </>
  );
}
