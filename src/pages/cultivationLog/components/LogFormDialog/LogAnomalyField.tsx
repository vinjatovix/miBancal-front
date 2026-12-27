import { t } from '../../../../i18n/core/t';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import { fitsTarget } from '../../utils/anomalyTargetFit';
import type { LogFormValues } from '../../utils/logForm';
import type { LogCatalog } from '../../utils/logNames';
import type { LogFormErrors } from '../../utils/validateLogForm';
import LogChoiceField from './LogChoiceField';
import LogFieldLoadError from './LogFieldLoadError';

export interface LogAnomalyFieldProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly catalog: LogCatalog<AnomalySummary>;
  readonly today: string;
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
  today,
  onChange
}: LogAnomalyFieldProps) {
  const isRecovery = values.type === 'recovery';
  return (
    <>
      <LogChoiceField
        field="anomalySlug"
        label={t(
          isRecovery
            ? 'cultivationLog.form.recoveredAnomaly'
            : 'cultivationLog.form.anomaly'
        )}
        value={values.anomalySlug}
        isDisabled={catalog.isLoading}
        placeholder={t(
          catalog.isLoading
            ? 'cultivationLog.entry.loading'
            : 'cultivationLog.picker.choose'
        )}
        options={offeredAnomalies(values, catalog.items)
          .map((anomaly) => ({ value: anomaly.slug, label: anomaly.name }))
          .sort((left, right) => left.label.localeCompare(right.label, 'es'))}
        error={errors.anomalySlug}
        today={today}
        onChange={(anomalySlug) => onChange({ anomalySlug })}
      />
      {Boolean(catalog.error) && (
        <LogFieldLoadError
          text={t('cultivationLog.loadErrors.anomalies')}
          onRetry={catalog.retry}
        />
      )}
    </>
  );
}
