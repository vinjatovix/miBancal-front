import { t } from '../../../../i18n/core/t';
import {
  LOG_AMOUNT_UNITS,
  LOG_CONCENTRATION_UNITS,
  LOG_FERTILIZATION_METHODS,
  LOG_MULCH_MATERIALS,
  LOG_PRUNING_INTENSITIES,
  LOG_PRUNING_KINDS,
  LOG_SOIL_METHODS,
  LOG_TREATMENT_TARGETS,
  LOG_TYPES,
  type LogTreatmentTarget
} from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogCatalogs } from '../../hooks/useLogCatalogs';
import { logTypeText } from '../../utils/cultivationLogTexts';
import { hasDetailFields, type LogFormValues } from '../../utils/logForm';
import type { LogFormErrorTexts } from '../../utils/logFormTexts';
import LogAnomalyField from './LogAnomalyField';
import LogEnumField from './LogEnumField';
import LogProductField from './LogProductField';
import LogQuantityField from './LogQuantityField';

import './logDetailFields.css';

export interface LogDetailFieldsProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrorTexts;
  readonly catalogs: LogCatalogs;
  readonly treatmentTargets?: readonly LogTreatmentTarget[];
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

function TreatmentDetails(props: LogDetailFieldsProps) {
  const { values, errors, treatmentTargets, onChange } = props;
  const targets = treatmentTargets ?? LOG_TREATMENT_TARGETS;
  return (
    <>
      {targets.length > 1 && (
        <LogEnumField
          label={t('cultivationLog.form.target')}
          placeholder={t('cultivationLog.picker.choose')}
          values={targets}
          toKey={(target) => `cultivationLog.target.${target}`}
          value={values.target}
          error={errors.target}
          onChange={(target) => onChange({ target })}
        />
      )}
      <ProductDetails {...props} />
      {!treatmentTargets && (
        <LogAnomalyField {...props} catalog={props.catalogs.anomalies} />
      )}
    </>
  );
}

function ProductDetails(props: LogDetailFieldsProps) {
  const { values, errors, onChange } = props;
  return (
    <>
      <LogProductField {...props} catalog={props.catalogs.gardenInputs} />
      <LogQuantityField
        label={t('cultivationLog.form.amount')}
        value={values.amount}
        error={errors.amount}
        unit={{
          label: t('cultivationLog.form.amountUnit'),
          value: values.amountUnit,
          options: LOG_AMOUNT_UNITS,
          onChange: (amountUnit) => onChange({ amountUnit })
        }}
        onChange={(amount) => onChange({ amount })}
      />
      <LogQuantityField
        label={t('cultivationLog.form.concentration')}
        value={values.concentration}
        error={errors.concentration}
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
  const { values, errors, onChange } = props;
  const none = t('cultivationLog.form.none');
  const choose = t('cultivationLog.picker.choose');
  switch (values.type) {
    case LOG_TYPES.watering:
      return (
        <LogQuantityField
          label={t('cultivationLog.form.liters')}
          value={values.liters}
          error={errors.liters}
          onChange={(liters) => onChange({ liters })}
        />
      );
    case LOG_TYPES.harvest:
      return (
        <LogQuantityField
          label={t('cultivationLog.form.grams')}
          value={values.grams}
          error={errors.grams}
          onChange={(grams) => onChange({ grams })}
        />
      );
    case LOG_TYPES.fertilization:
      return (
        <>
          <ProductDetails {...props} />
          <LogEnumField
            label={t('cultivationLog.form.method')}
            placeholder={choose}
            values={LOG_FERTILIZATION_METHODS}
            toKey={(method) => `cultivationLog.method.${method}`}
            value={values.method}
            error={errors.method}
            onChange={(method) => onChange({ method })}
          />
        </>
      );
    case LOG_TYPES.pruning:
      return (
        <>
          <LogEnumField
            label={t('cultivationLog.form.kind')}
            placeholder={none}
            values={LOG_PRUNING_KINDS}
            toKey={(kind) => `cultivationLog.kind.${kind}`}
            value={values.kind}
            error={errors.kind}
            onChange={(kind) => onChange({ kind })}
          />
          <LogEnumField
            label={t('cultivationLog.form.intensity')}
            placeholder={none}
            values={LOG_PRUNING_INTENSITIES}
            toKey={(intensity) => `cultivationLog.intensity.${intensity}`}
            value={values.intensity}
            error={errors.intensity}
            onChange={(intensity) => onChange({ intensity })}
          />
        </>
      );
    case LOG_TYPES.treatment:
      return <TreatmentDetails {...props} />;
    case LOG_TYPES.recovery:
      return <LogAnomalyField {...props} catalog={props.catalogs.anomalies} />;
    case LOG_TYPES.mulching:
      return (
        <LogEnumField
          label={t('cultivationLog.form.material')}
          placeholder={none}
          values={LOG_MULCH_MATERIALS}
          toKey={(material) => `cultivationLog.material.${material}`}
          value={values.material}
          error={errors.material}
          onChange={(material) => onChange({ material })}
        />
      );
    case LOG_TYPES.soilPreparation:
      return (
        <LogEnumField
          label={t('cultivationLog.form.soilMethod')}
          placeholder={none}
          values={LOG_SOIL_METHODS}
          toKey={(soilMethod) => `cultivationLog.soilMethod.${soilMethod}`}
          value={values.soilMethod}
          error={errors.soilMethod}
          onChange={(soilMethod) => onChange({ soilMethod })}
        />
      );
    default:
      return null;
  }
}

export default function LogDetailFields(props: LogDetailFieldsProps) {
  const { type } = props.values;
  if (type === '' || !hasDetailFields(type)) return null;
  return (
    <fieldset
      className="log-details"
      aria-label={t('cultivationLog.form.details', {
        type: logTypeText(type).toLocaleLowerCase('es')
      })}
    >
      <TypeDetails {...props} />
    </fieldset>
  );
}
