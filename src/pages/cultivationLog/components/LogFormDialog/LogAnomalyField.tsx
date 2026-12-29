import { t } from '../../../../i18n/core/t';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import { fitsTarget } from '../../utils/anomalyTargetFit';
import type { LogFormValues } from '../../utils/logForm';
import type { LogCatalog } from '../../utils/logNames';
import type { LogFormErrorTexts } from '../../utils/logFormTexts';

export interface LogAnomalyFieldProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrorTexts;
  readonly catalog: LogCatalog<AnomalySummary>;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

function offeredAnomalies(
  values: LogFormValues,
  anomalies: readonly AnomalySummary[]
): readonly AnomalySummary[] {
  const { target } = values;
  if (values.type !== 'treatment' || target === '') return anomalies;
  return anomalies.filter((anomaly) => fitsTarget(anomaly.category, target));
}

export default function LogAnomalyField({
  values,
  errors,
  catalog,
  onChange
}: LogAnomalyFieldProps) {
  const isRecovery = values.type === 'recovery';
  return (
    <SelectField
      density="compact"
      label={t(
        isRecovery
          ? 'cultivationLog.form.recoveredAnomaly'
          : 'cultivationLog.form.anomaly'
      )}
      value={values.anomalySlug}
      disabled={catalog.isLoading}
      placeholder={t(
        catalog.isLoading
          ? 'cultivationLog.entry.loading'
          : 'cultivationLog.picker.choose'
      )}
      options={offeredAnomalies(values, catalog.items)
        .map((anomaly) => ({ value: anomaly.slug, label: anomaly.name }))
        .sort((left, right) => left.label.localeCompare(right.label, 'es'))}
      error={errors.anomalySlug}
      footer={
        <LoadErrorNotice
          error={catalog.error}
          text={t('cultivationLog.loadErrors.anomalies')}
          onRetry={catalog.retry}
        />
      }
      onChange={(anomalySlug) => onChange({ anomalySlug })}
    />
  );
}
