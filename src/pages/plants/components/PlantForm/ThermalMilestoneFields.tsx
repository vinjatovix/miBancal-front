import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import { FormRemoveButton } from '../../../../shared/components/FormButtons';
import Select from '../../../../shared/components/Select/Select';
import {
  THERMAL_FROM_EVENTS,
  THERMAL_TEXT_MAX_LENGTH,
  type ThermalFromEvent,
  type ThermalMilestoneName
} from '../../../../types/Plants/PlantThermal';
import { ThermalFieldError } from './ThermalFieldError';
import { fieldErrorAria } from './utils/fieldErrorAria';
import type { ThermalMilestoneFormItem } from './types';

interface ThermalMilestoneFieldsProps {
  readonly idPrefix: string;
  readonly index: number;
  readonly milestone: ThermalMilestoneFormItem;
  readonly phaseOptions: readonly ThermalMilestoneName[];
  readonly errors: Record<string, string>;
  readonly isOnlyMilestone: boolean;
  readonly onChange: (next: ThermalMilestoneFormItem) => void;
  readonly onRemove: () => void;
}

export function ThermalMilestoneFields({
  idPrefix,
  index,
  milestone,
  phaseOptions,
  errors,
  isOnlyMilestone,
  onChange,
  onRemove
}: ThermalMilestoneFieldsProps) {
  const n = index + 1;
  const id = (field: string) => `${idPrefix}-milestone-${index}-${field}`;
  const errorKey = (field: string) => `thermalMilestone_${index}_${field}`;
  const errorOf = (field: string) => errors[errorKey(field)];
  const update = (patch: Partial<ThermalMilestoneFormItem>) =>
    onChange({ ...milestone, ...patch });

  return (
    <fieldset
      aria-label={t('plant.form.thermal.milestone_group', { n })}
      className="plant-form__item-card"
    >
      <div className="plant-form__item-header">
        <span className="plant-form__label">
          {t('plant.form.thermal.milestone_group', { n })}
        </span>
        <FormRemoveButton
          onClick={onRemove}
          disabled={isOnlyMilestone}
          ariaLabel={t('plant.form.thermal.remove_milestone', { n })}
          label={t('plant.form.thermal.remove_milestone', { n })}
        />
      </div>
      <div className="plant-form__row">
        <div className="plant-form__field">
          <label htmlFor={id('phase')} className="plant-form__label">
            {t('plant.form.thermal.phase')}
          </label>
          <Select
            id={id('phase')}
            value={milestone.milestone}
            options={phaseOptions.map((name) => ({
              value: name,
              label: tValue('plant.thermal.milestoneValues', name)
            }))}
            onChange={(event) =>
              update({ milestone: event.target.value as ThermalMilestoneName })
            }
            {...fieldErrorAria(id('phase-error'), errorOf('name'))}
          />
          <ThermalFieldError id={id('phase-error')} message={errorOf('name')} />
        </div>
        <div className="plant-form__field">
          <label htmlFor={id('gdd')} className="plant-form__label">
            {t('plant.form.thermal.gdd')}
          </label>
          <input
            id={id('gdd')}
            type="number"
            step="any"
            className="plant-form__input"
            value={milestone.targetGdd}
            onChange={(event) => update({ targetGdd: event.target.value })}
            {...fieldErrorAria(id('gdd-error'), errorOf('gdd'))}
          />
          <ThermalFieldError id={id('gdd-error')} message={errorOf('gdd')} />
        </div>
        <div className="plant-form__field">
          <label htmlFor={id('from')} className="plant-form__label">
            {t('plant.form.thermal.from_event')}
          </label>
          <Select
            id={id('from')}
            value={milestone.fromEvent}
            options={THERMAL_FROM_EVENTS.map((event) => ({
              value: event,
              label: t(`plant.form.thermal.fromEventOptions.${event}`)
            }))}
            onChange={(event) =>
              update({ fromEvent: event.target.value as ThermalFromEvent })
            }
            {...fieldErrorAria(id('from-error'), errorOf('fromEvent'))}
          />
          <ThermalFieldError
            id={id('from-error')}
            message={errorOf('fromEvent')}
          />
        </div>
      </div>
      <div className="plant-form__field">
        <label htmlFor={id('description')} className="plant-form__label">
          {t('plant.form.thermal.description')}
        </label>
        <textarea
          id={id('description')}
          className="plant-form__textarea"
          rows={2}
          maxLength={THERMAL_TEXT_MAX_LENGTH}
          value={milestone.description}
          onChange={(event) => update({ description: event.target.value })}
          {...fieldErrorAria(id('description-error'), errorOf('description'))}
        />
        <ThermalFieldError
          id={id('description-error')}
          message={errorOf('description')}
        />
      </div>
      <label className="plant-form__checkbox-group">
        <input
          type="checkbox"
          checked={milestone.approximate}
          onChange={(event) => update({ approximate: event.target.checked })}
        />
        <span className="plant-form__label">
          {t('plant.form.thermal.approximate')}
        </span>
      </label>
    </fieldset>
  );
}
