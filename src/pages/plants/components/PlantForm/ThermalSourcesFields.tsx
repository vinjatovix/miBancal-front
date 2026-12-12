import { t } from '../../../../i18n/core/t';
import {
  FormAddButton,
  FormRemoveButton
} from '../../../../shared/components/FormButtons';
import { THERMAL_TEXT_MAX_LENGTH } from '../../../../types/Plants/PlantThermal';
import { ThermalFieldError } from './ThermalFieldError';
import { fieldErrorAria } from './utils/fieldErrorAria';
import type { ThermalSourceFormItem } from './types';
import { emptyThermalSource } from './utils/plantFormThermalMapper';

interface ThermalSourcesFieldsProps {
  readonly idPrefix: string;
  readonly sources: readonly ThermalSourceFormItem[];
  readonly errors: Record<string, string>;
  readonly onChange: (next: ThermalSourceFormItem[]) => void;
}

export function ThermalSourcesFields({
  idPrefix,
  sources,
  errors,
  onChange
}: ThermalSourcesFieldsProps) {
  const updateText = (index: number, text: string) =>
    onChange(
      sources.map((source, position) =>
        position === index ? { ...source, text } : source
      )
    );

  return (
    <div className="plant-form__field">
      <ThermalFieldError
        id={`${idPrefix}-sources-error`}
        message={errors.thermalSources}
      />
      <fieldset
        aria-label={t('plant.form.thermal.sources_group')}
        className="plant-form__items-list"
      >
        <span className="plant-form__label">
          {t('plant.form.thermal.sources_group')}
        </span>
        {sources.map((source, index) => {
          const n = index + 1;
          const inputId = `${idPrefix}-source-${index}`;
          const errorId = `${inputId}-error`;
          const message = errors[`thermalSource_${index}`];
          return (
            <div key={source.id} className="plant-form__field">
              <div className="plant-form__row">
                <input
                  id={inputId}
                  type="text"
                  className="plant-form__input"
                  aria-label={t('plant.form.thermal.source', { n })}
                  maxLength={THERMAL_TEXT_MAX_LENGTH}
                  value={source.text}
                  onChange={(event) => updateText(index, event.target.value)}
                  {...fieldErrorAria(errorId, message)}
                />
                <FormRemoveButton
                  iconOnly
                  onClick={() =>
                    onChange(
                      sources.filter((_, position) => position !== index)
                    )
                  }
                  ariaLabel={t('plant.form.thermal.remove_source', { n })}
                />
              </div>
              <ThermalFieldError id={errorId} message={message} />
            </div>
          );
        })}
        <div>
          <FormAddButton
            onClick={() => onChange([...sources, emptyThermalSource()])}
            label={t('plant.form.thermal.add_source')}
          />
        </div>
      </fieldset>
    </div>
  );
}
