import { t } from '../../../../i18n/core/t';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import RadioField from '../../../../shared/components/RadioField/RadioField';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import JournalPlaceFields from '../../../journal/components/JournalPlaceFields/JournalPlaceFields';
import type { LogScope } from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import {
  cropGroupText,
  logBedOptionLabel
} from '../../utils/cultivationLogTexts';
import {
  buildCropSetSections,
  resolveCropSetPlants,
  withoutPlannedCrops
} from '../../utils/cropSetGroups';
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
  readonly key: 'scopeBed' | 'scopeCrops' | 'scopeInstance';
}[] = [
  { scope: 'bed', key: 'scopeBed' },
  { scope: 'crops', key: 'scopeCrops' },
  { scope: 'instance', key: 'scopeInstance' }
];

function noCropsText(hasStartedCrops: boolean, hasPlannedCrops: boolean) {
  if (hasStartedCrops) return t('cultivationLog.form.noCropsThatDay');
  return hasPlannedCrops
    ? t('cultivationLog.form.onlyPlannedCrops')
    : t('cultivationLog.form.noCrops');
}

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
  const wantsCrops = values.scope === 'crops';
  const startedGroups = withoutPlannedCrops(activeGroups, today);
  const hasStartedCrops = startedGroups.length + retiredGroups.length > 0;
  const sections = buildCropSetSections(
    activeGroups,
    retiredGroups,
    values.date,
    values.bedId
  );
  const hasNoCrops =
    (wantsCrop || wantsCrops) &&
    values.bedId !== '' &&
    !garden.isHistoryLoading &&
    !garden.historyError &&
    (wantsCrops ? sections.all.length === 0 : !hasStartedCrops);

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
      <JournalPlaceFields
        bed={{
          label: t('cultivationLog.picker.bed'),
          value: values.bedId,
          disabled: isLoadingBeds,
          placeholder: t(
            isLoadingBeds
              ? 'cultivationLog.entry.loading'
              : 'cultivationLog.picker.choose'
          ),
          options: garden.beds.map((bed) => ({
            value: bed.id,
            label: logBedOptionLabel(bed)
          })),
          error: errors.bedId,
          footer: (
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
          ),
          onChange: (bedId) => onChange({ bedId })
        }}
        noCropsNotice={{
          show: hasNoCrops,
          text: noCropsText(hasStartedCrops, activeGroups.length > 0),
          actionLabel: t('cultivationLog.form.recordForBed'),
          onAction: () => onChange({ scope: 'bed' })
        }}
        cropField={
          wantsCrops && (
            <SelectField
              density="compact"
              label={t('cultivationLog.picker.crop')}
              value={values.cropKey}
              disabled={garden.isHistoryLoading}
              placeholder={t(
                garden.isHistoryLoading && values.bedId !== ''
                  ? 'cultivationLog.entry.loading'
                  : 'cultivationLog.picker.choose'
              )}
              error={errors.cropKey ?? errors.plantInstanceIds}
              onChange={(cropKey) => {
                const plantInstanceIds = resolveCropSetPlants(
                  activeGroups,
                  retiredGroups,
                  cropKey,
                  values.bedId,
                  values.date
                );
                onChange({ cropKey, plantInstanceIds });
              }}
            >
              {sections.active.length > 0 && (
                <optgroup label={t('cultivationLog.picker.active')}>
                  {sections.active.map((group) => (
                    <option key={group.key} value={group.key}>
                      {cropGroupText(group, today)}
                    </option>
                  ))}
                </optgroup>
              )}
              {sections.retired.length > 0 && (
                <optgroup label={t('cultivationLog.picker.retired')}>
                  {sections.retired.map((group) => (
                    <option key={group.key} value={group.key}>
                      {cropGroupText(group, today)}
                    </option>
                  ))}
                </optgroup>
              )}
            </SelectField>
          )
        }
        plantField={
          wantsCrop && (
            <LogCropPicker
              activeGroups={startedGroups}
              retiredGroups={retiredGroups}
              value={values.plantInstanceId}
              today={today}
              placeholder={t('cultivationLog.picker.choose')}
              isLoading={garden.isHistoryLoading && values.bedId !== ''}
              error={errors.plantInstanceId}
              onChange={(plantInstanceId) => onChange({ plantInstanceId })}
            />
          )
        }
        footer={
          (wantsCrop || wantsCrops) && (
            <LoadErrorNotice
              error={garden.historyError}
              text={t('cultivationLog.loadErrors.history')}
              onRetry={garden.retryHistory}
            />
          )
        }
      />
    </>
  );
}
