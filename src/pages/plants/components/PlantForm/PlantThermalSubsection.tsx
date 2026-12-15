import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import { FormAddButton } from '../../../../shared/components/FormButtons';
import { THERMAL_MAX_MILESTONES } from '../../../../types/Plants/PlantThermal';
import { ThermalFieldError } from './ThermalFieldError';
import { fieldErrorAria } from './utils/fieldErrorAria';
import { ThermalMilestoneFields } from './ThermalMilestoneFields';
import { ThermalSourcesFields } from './ThermalSourcesFields';
import type { PlantFormState, ThermalFormState } from './types';
import { emptyThermalMilestone } from './utils/plantFormThermalMapper';
import {
  freeMilestoneNames,
  phaseOptionsFor
} from './utils/thermalMilestonePhases';

interface Props {
  readonly values: PlantFormState;
  readonly errors: Record<string, string>;
  readonly onChange: <K extends keyof PlantFormState>(
    field: K,
    value: PlantFormState[K]
  ) => void;
}

export function PlantThermalSubsection({ values, errors, onChange }: Props) {
  const idPrefix = useId();
  const { thermal } = values;
  const updateThermal = (patch: Partial<ThermalFormState>) =>
    onChange('thermal', { ...thermal, ...patch });
  const freeNames = freeMilestoneNames(thermal.milestones);

  const addMilestone = () => {
    const [nextName] = freeNames;
    if (!nextName) return;
    updateThermal({
      milestones: [...thermal.milestones, emptyThermalMilestone(nextName)]
    });
  };

  return (
    <div className="plant-form__subsection">
      <label className="plant-form__checkbox-group">
        <input
          type="checkbox"
          role="switch"
          checked={values.thermalEnabled}
          onChange={(event) => onChange('thermalEnabled', event.target.checked)}
        />
        <span className="plant-form__label">
          {t('plant.form.thermal.switch')}
        </span>
      </label>

      {values.thermalEnabled && (
        <>
          <div className="plant-form__row">
            <div className="plant-form__field">
              <label htmlFor={`${idPrefix}-base`} className="plant-form__label">
                {t('plant.form.thermal.base')}
              </label>
              <input
                id={`${idPrefix}-base`}
                type="number"
                step="any"
                aria-required="true"
                className="plant-form__input"
                value={thermal.baseTemperature}
                onChange={(event) =>
                  updateThermal({ baseTemperature: event.target.value })
                }
                {...fieldErrorAria(
                  `${idPrefix}-base-error`,
                  errors.thermalBase
                )}
              />
              <ThermalFieldError
                id={`${idPrefix}-base-error`}
                message={errors.thermalBase}
              />
            </div>
            <div className="plant-form__field">
              <label
                htmlFor={`${idPrefix}-cutoff`}
                className="plant-form__label"
              >
                {t('plant.form.thermal.cutoff')}
              </label>
              <input
                id={`${idPrefix}-cutoff`}
                type="number"
                step="any"
                className="plant-form__input"
                value={thermal.upperCutoff}
                onChange={(event) =>
                  updateThermal({ upperCutoff: event.target.value })
                }
                {...fieldErrorAria(
                  `${idPrefix}-cutoff-error`,
                  errors.thermalCutoff
                )}
              />
              <ThermalFieldError
                id={`${idPrefix}-cutoff-error`}
                message={errors.thermalCutoff}
              />
            </div>
          </div>

          <ThermalFieldError
            id={`${idPrefix}-milestones-error`}
            message={errors.thermalMilestones}
          />
          <div className="plant-form__items-list">
            {thermal.milestones.map((milestone, index) => (
              <ThermalMilestoneFields
                key={milestone.id}
                idPrefix={idPrefix}
                index={index}
                milestone={milestone}
                phaseOptions={phaseOptionsFor(milestone, thermal.milestones)}
                errors={errors}
                isOnlyMilestone={thermal.milestones.length === 1}
                onChange={(next) =>
                  updateThermal({
                    milestones: thermal.milestones.map((item, position) =>
                      position === index ? next : item
                    )
                  })
                }
                onRemove={() =>
                  updateThermal({
                    milestones: thermal.milestones.filter(
                      (_, position) => position !== index
                    )
                  })
                }
              />
            ))}
          </div>
          <div>
            <FormAddButton
              onClick={addMilestone}
              disabled={thermal.milestones.length >= THERMAL_MAX_MILESTONES}
              label={t('plant.form.thermal.add_milestone')}
            />
          </div>

          <ThermalSourcesFields
            idPrefix={idPrefix}
            sources={thermal.sources}
            errors={errors}
            onChange={(sources) => updateThermal({ sources })}
          />
        </>
      )}
    </div>
  );
}
