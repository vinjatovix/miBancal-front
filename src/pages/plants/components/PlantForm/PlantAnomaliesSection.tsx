import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import Badge from '../../../../shared/components/Badge/Badge';
import { FormRemoveButton } from '../../../../shared/components/FormButtons';
import { useAnomalyCatalog } from '../../../../shared/hooks/useAnomalyCatalog';
import { usePlantAnomalySummaries } from '../../hooks/usePlantAnomalySummaries';
import { AnomalyPicker } from './AnomalyPicker';
import type { PlantAnomalyFormRow, PlantFormState } from './types';
import { buildAnomalyFormRows } from './utils/plantFormAnomalyMapper';
import { PLANT_MAX_ANOMALIES } from './utils/validatePlantAnomalies';

interface Props {
  readonly values: PlantFormState;
  readonly errors: Record<string, string>;
  readonly onChange: <K extends keyof PlantFormState>(
    field: K,
    value: PlantFormState[K]
  ) => void;
  readonly originalAnomalies: readonly string[];
}

function AnomalyRow({
  row,
  index,
  onRemove
}: {
  readonly row: PlantAnomalyFormRow;
  readonly index: number;
  readonly onRemove: () => void;
}) {
  const label = row.name ?? row.slug;
  const errorId = `anomaly-error-${index}`;
  return (
    <li className="plant-form__anomaly">
      <div className="plant-form__anomaly-main">
        <span className="plant-form__anomaly-name">{label}</span>
        {row.category && (
          <span className="plant-form__anomaly-category">
            {tValue('anomaly.categoryValues', row.category)}
          </span>
        )}
        {row.isRetired && (
          <Badge variant="deleted">
            {t('plant.form.anomalies.retired_badge')}
          </Badge>
        )}
        <span className="plant-form__anomaly-remove">
          <FormRemoveButton
            onClick={onRemove}
            iconOnly
            ariaLabel={t('plant.form.anomalies.remove', { name: label })}
            describedBy={row.error ? errorId : undefined}
          />
        </span>
      </div>
      {row.error && (
        <span id={errorId} role="alert" className="plant-form__error">
          {row.error}
        </span>
      )}
    </li>
  );
}

export function PlantAnomaliesSection({
  values,
  errors,
  onChange,
  originalAnomalies
}: Props) {
  const catalog = useAnomalyCatalog();
  const summaries = usePlantAnomalySummaries(originalAnomalies);
  const rows = buildAnomalyFormRows(
    values.anomalies,
    summaries.data ?? [],
    catalog.data ?? [],
    summaries.isSuccess
  ).map((row, index) => ({ ...row, error: errors[`anomaly_${index}`] }));

  const handleRemove = (index: number) =>
    onChange(
      'anomalies',
      values.anomalies.filter((_, position) => position !== index)
    );

  return (
    <fieldset className="plant-form__section">
      <legend className="plant-form__section-title">
        {t('plant.form.anomalies.legend')}
      </legend>

      <AnomalyPicker
        catalog={catalog}
        selectedSlugs={values.anomalies}
        isAtMax={values.anomalies.length >= PLANT_MAX_ANOMALIES}
        onAdd={(slug) => onChange('anomalies', [...values.anomalies, slug])}
      />
      {errors.anomalies && (
        <span role="alert" className="plant-form__error">
          {errors.anomalies}
        </span>
      )}

      {rows.length === 0 ? (
        <p className="plant-form__empty-text">
          {t('plant.form.anomalies.empty')}
        </p>
      ) : (
        <ol
          className="plant-form__anomalies"
          aria-label={t('plant.form.anomalies.selected_label')}
        >
          {rows.map((row, index) => (
            <AnomalyRow
              key={row.slug}
              row={row}
              index={index}
              onRemove={() => handleRemove(index)}
            />
          ))}
        </ol>
      )}
    </fieldset>
  );
}
