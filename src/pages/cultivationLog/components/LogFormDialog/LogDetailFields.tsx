import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  LOG_AMOUNT_UNITS,
  LOG_CONCENTRATION_UNITS,
  LOG_FERTILIZATION_METHODS,
  LOG_PRUNING_INTENSITIES,
  LOG_PRUNING_KINDS,
  LOG_TREATMENT_TARGETS,
  isLogFertilizationMethod,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogTreatmentTarget
} from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogCatalogs } from '../../hooks/useLogCatalogs';
import { logTypeText } from '../../utils/cultivationLogTexts';
import type { LogFormValues } from '../../utils/logForm';
import type { LogFormErrors } from '../../utils/validateLogForm';
import LogAnomalyField from './LogAnomalyField';
import LogChoiceField from './LogChoiceField';
import LogProductField from './LogProductField';
import LogQuantityField from './LogQuantityField';

export interface LogDetailFieldsProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly catalogs: LogCatalogs;
  readonly today: string;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

function optionsOf<T extends string>(
  values: readonly T[],
  toKey: (value: T) => I18nKey
) {
  return values.map((value) => ({ value, label: t(toKey(value)) }));
}

function ProductDetails(props: LogDetailFieldsProps) {
  const { values, errors, today, onChange } = props;
  return (
    <>
      <LogProductField {...props} catalog={props.catalogs.gardenInputs} />
      <LogQuantityField
        field="amount"
        label={t('cultivationLog.form.amount')}
        value={values.amount}
        error={errors.amount}
        today={today}
        unit={{
          label: t('cultivationLog.form.amountUnit'),
          value: values.amountUnit,
          options: LOG_AMOUNT_UNITS,
          onChange: (amountUnit) => onChange({ amountUnit })
        }}
        onChange={(amount) => onChange({ amount })}
      />
      <LogQuantityField
        field="concentration"
        label={t('cultivationLog.form.concentration')}
        value={values.concentration}
        error={errors.concentration}
        today={today}
        unit={{
          label: t('cultivationLog.form.concentrationUnit'),
          value: values.concentrationUnit,
          options: LOG_CONCENTRATION_UNITS,
          onChange: (concentrationUnit) => onChange({ concentrationUnit })
        }}
        onChange={(concentration) => onChange({ concentration })}
      />
    </>
  );
}

function TypeDetails(props: LogDetailFieldsProps) {
  const { values, errors, today, onChange } = props;
  const none = t('cultivationLog.form.none');
  const choose = t('cultivationLog.picker.choose');
  switch (values.type) {
    case 'watering':
      return (
        <LogQuantityField
          field="liters"
          label={t('cultivationLog.form.liters')}
          value={values.liters}
          error={errors.liters}
          today={today}
          onChange={(liters) => onChange({ liters })}
        />
      );
    case 'harvest':
      return (
        <LogQuantityField
          field="grams"
          label={t('cultivationLog.form.grams')}
          value={values.grams}
          error={errors.grams}
          today={today}
          onChange={(grams) => onChange({ grams })}
        />
      );
    case 'fertilization':
      return (
        <>
          <ProductDetails {...props} />
          <LogChoiceField
            field="method"
            label={t('cultivationLog.form.method')}
            value={values.method}
            placeholder={choose}
            options={optionsOf(
              LOG_FERTILIZATION_METHODS,
              (method) => `cultivationLog.method.${method}`
            )}
            error={errors.method}
            today={today}
            onChange={(method) =>
              onChange({
                method: isLogFertilizationMethod(method) ? method : ''
              })
            }
          />
        </>
      );
    case 'pruning':
      return (
        <>
          <LogChoiceField
            field="kind"
            label={t('cultivationLog.form.kind')}
            value={values.kind}
            placeholder={none}
            options={optionsOf(
              LOG_PRUNING_KINDS,
              (kind) => `cultivationLog.kind.${kind}`
            )}
            error={errors.kind}
            today={today}
            onChange={(kind) =>
              onChange({ kind: isLogPruningKind(kind) ? kind : '' })
            }
          />
          <LogChoiceField
            field="intensity"
            label={t('cultivationLog.form.intensity')}
            value={values.intensity}
            placeholder={none}
            options={optionsOf(
              LOG_PRUNING_INTENSITIES,
              (intensity) => `cultivationLog.intensity.${intensity}`
            )}
            error={errors.intensity}
            today={today}
            onChange={(intensity) =>
              onChange({
                intensity: isLogPruningIntensity(intensity) ? intensity : ''
              })
            }
          />
        </>
      );
    case 'treatment':
      return (
        <>
          <LogChoiceField
            field="target"
            label={t('cultivationLog.form.target')}
            value={values.target}
            placeholder={choose}
            options={optionsOf(
              LOG_TREATMENT_TARGETS,
              (target) => `cultivationLog.target.${target}`
            )}
            error={errors.target}
            today={today}
            onChange={(target) =>
              onChange({ target: isLogTreatmentTarget(target) ? target : '' })
            }
          />
          <ProductDetails {...props} />
          <LogAnomalyField {...props} catalog={props.catalogs.anomalies} />
        </>
      );
    case 'recovery':
      return <LogAnomalyField {...props} catalog={props.catalogs.anomalies} />;
    default:
      return null;
  }
}

export default function LogDetailFields(props: LogDetailFieldsProps) {
  const { type } = props.values;
  if (type === '') return null;
  return (
    <fieldset
      className="log-form__details"
      aria-label={t('cultivationLog.form.details', {
        type: logTypeText(type).toLocaleLowerCase('es')
      })}
    >
      <TypeDetails {...props} />
    </fieldset>
  );
}
