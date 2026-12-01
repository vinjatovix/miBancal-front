import { t } from '../../../../../i18n/core/t';
import type { PlantFormState, PlantFormValidationContext } from '../types';
import { arraysEqual } from './plantFormAnomalyMapper';

export const PLANT_MAX_ANOMALIES = 200;

function retiredAnomalyErrors(
  state: PlantFormState,
  context: PlantFormValidationContext
): Record<string, string> {
  if (arraysEqual(state.anomalies, context.originalAnomalies)) {
    return {};
  }
  return Object.fromEntries(
    state.anomalies.flatMap((slug, index) =>
      context.retiredSlugs.has(slug)
        ? [[`anomaly_${index}`, t('plant.form.anomalies.retired_error')]]
        : []
    )
  );
}

export function validatePlantAnomalies(
  state: PlantFormState,
  context?: PlantFormValidationContext
): Record<string, string> {
  const errors = context ? retiredAnomalyErrors(state, context) : {};
  if (state.anomalies.length > PLANT_MAX_ANOMALIES) {
    errors.anomalies = t('plant.form.anomalies.max_reached');
  }
  return errors;
}
