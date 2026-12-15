import { t } from '../../../../../i18n/core/t';
import {
  THERMAL_BASE_MAX,
  THERMAL_BASE_MIN,
  THERMAL_CUTOFF_MAX,
  THERMAL_FROM_EVENTS,
  THERMAL_MAX_MILESTONES,
  THERMAL_MAX_SOURCES,
  THERMAL_TEXT_MAX_LENGTH
} from '../../../../../types/Plants/PlantThermal';
import type {
  PlantFormState,
  ThermalFormState,
  ThermalMilestoneFormItem
} from '../types';
import { parseThermalNumber } from './plantFormThermalMapper';

type Errors = Record<string, string>;

function baseError(base: number | undefined, raw: string): string | null {
  if (!raw.trim()) return t('plant.form.thermal.validation.base_required');
  if (base === undefined)
    return t('plant.form.thermal.validation.not_a_number');
  if (base < THERMAL_BASE_MIN || base > THERMAL_BASE_MAX) {
    return t('plant.form.thermal.validation.base_range');
  }
  return null;
}

function cutoffError(cutoff: number | undefined, base: number | undefined) {
  if (cutoff === undefined)
    return t('plant.form.thermal.validation.not_a_number');
  if (cutoff > THERMAL_CUTOFF_MAX) {
    return t('plant.form.thermal.validation.cutoff_range');
  }
  if (base !== undefined && cutoff <= base) {
    return t('plant.form.thermal.validation.cutoff_above_base');
  }
  return null;
}

function validateThermalTemperatures(thermal: ThermalFormState): Errors {
  const errors: Errors = {};
  const base = parseThermalNumber(thermal.baseTemperature);
  const baseMessage = baseError(base, thermal.baseTemperature);
  if (baseMessage) errors.thermalBase = baseMessage;
  if (thermal.upperCutoff.trim()) {
    const cutoffMessage = cutoffError(
      parseThermalNumber(thermal.upperCutoff),
      base
    );
    if (cutoffMessage) errors.thermalCutoff = cutoffMessage;
  }
  return errors;
}

function textError(value: string): string | null {
  if (!/\S/.test(value)) return t('plant.form.thermal.validation.text_blank');
  if (value.length > THERMAL_TEXT_MAX_LENGTH) {
    return t('plant.form.thermal.validation.text_too_long');
  }
  return null;
}

function gddError(raw: string): string | null {
  const gdd = parseThermalNumber(raw);
  return gdd === undefined || gdd <= 0
    ? t('plant.form.thermal.validation.gdd_positive')
    : null;
}

function milestoneErrors(
  milestone: ThermalMilestoneFormItem,
  index: number,
  isRepeated: boolean
): Errors {
  const prefix = `thermalMilestone_${index}`;
  const errors: Errors = {};
  if (isRepeated) {
    errors[`${prefix}_name`] = t(
      'plant.form.thermal.validation.milestone_repeated'
    );
  }
  const gddMessage = gddError(milestone.targetGdd);
  if (gddMessage) errors[`${prefix}_gdd`] = gddMessage;
  if (
    !(THERMAL_FROM_EVENTS as readonly string[]).includes(milestone.fromEvent)
  ) {
    errors[`${prefix}_fromEvent`] = t(
      'plant.form.thermal.validation.from_event_invalid'
    );
  }
  const descriptionMessage = milestone.description
    ? textError(milestone.description)
    : null;
  if (descriptionMessage) errors[`${prefix}_description`] = descriptionMessage;
  return errors;
}

function validateThermalMilestones(thermal: ThermalFormState): Errors {
  const { milestones } = thermal;
  const errors: Errors = {};
  if (milestones.length < 1 || milestones.length > THERMAL_MAX_MILESTONES) {
    errors.thermalMilestones = t(
      'plant.form.thermal.validation.milestones_count'
    );
  }
  const seen = new Set<string>();
  milestones.forEach((milestone, index) => {
    Object.assign(
      errors,
      milestoneErrors(milestone, index, seen.has(milestone.milestone))
    );
    seen.add(milestone.milestone);
  });
  return errors;
}

function validateThermalSources(thermal: ThermalFormState): Errors {
  const errors: Errors = {};
  if (thermal.sources.length > THERMAL_MAX_SOURCES) {
    errors.thermalSources = t('plant.form.thermal.validation.sources_max');
  }
  const seen = new Set<string>();
  thermal.sources.forEach(({ text }, index) => {
    const comparable = text.trim().toLowerCase();
    const message = seen.has(comparable)
      ? t('plant.form.thermal.validation.source_repeated')
      : textError(text.trim());
    if (message) errors[`thermalSource_${index}`] = message;
    seen.add(comparable);
  });
  return errors;
}

export function validatePlantThermal(state: PlantFormState): Errors {
  if (!state.thermalEnabled) return {};
  return {
    ...validateThermalTemperatures(state.thermal),
    ...validateThermalMilestones(state.thermal),
    ...validateThermalSources(state.thermal)
  };
}
