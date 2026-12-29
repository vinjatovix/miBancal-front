import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import Notice from '../../../../shared/components/Notice/Notice';
import RadioField from '../../../../shared/components/RadioField/RadioField';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import type { LogScope } from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import { logBedOptionLabel } from '../../utils/cultivationLogTexts';
import type { LogFormValues } from '../../utils/logForm';
import type { LogFormErrorTexts } from '../../utils/logFormTexts';
import LogCropPicker from '../LogCropPicker/LogCropPicker';

export interface LogPlaceFieldsProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrorTexts;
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
      <RadioField
        label={t('cultivationLog.form.scope')}
        value={values.scope}
        options={SCOPES.map(({ scope, key }) => ({
          value: scope,
          label: t(`cultivationLog.form.${key}`)
        }))}
        onChange={(scope) => onChange({ scope })}
      />
      <SelectField
        density="compact"
        label={t('cultivationLog.picker.bed')}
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
        error={errors.bedId}
        footer={
          <>
            <LoadErrorNotice
              error={garden.status === 'error'}
              text={t('cultivationLog.loadErrors.beds')}
              onRetry={garden.retryBeds}
            />
            <LoadErrorNotice
              error={garden.sharedError}
              text={t('journal.sharing.loadError')}
              onRetry={garden.retryShared}
            />
          </>
        }
        onChange={(bedId) => onChange({ bedId })}
      />
      {hasNoCrops && (
        <Notice density="compact" text={t('cultivationLog.form.noCrops')}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChange({ scope: 'bed' })}
          >
            {t('cultivationLog.form.recordForBed')}
          </Button>
        </Notice>
      )}
      {wantsCrop && !hasNoCrops && (
        <LogCropPicker
          activeGroups={activeGroups}
          retiredGroups={retiredGroups}
          value={values.plantInstanceId}
          today={today}
          placeholder={t('cultivationLog.picker.choose')}
          isLoading={garden.isHistoryLoading && values.bedId !== ''}
          error={errors.plantInstanceId}
          onChange={(plantInstanceId) => onChange({ plantInstanceId })}
        />
      )}
      {wantsCrop && (
        <LoadErrorNotice
          error={garden.historyError}
          text={t('cultivationLog.loadErrors.history')}
          onRetry={garden.retryHistory}
        />
      )}
    </>
  );
}
