import { reportMissingTranslation } from '../../shared/observability/reportMissingTranslation';
import { lookup } from './t';

export type ValueGroup =
  | 'anomaly.categoryValues'
  | 'anomaly.remedyPurposeValues'
  | 'anomaly.statusValues'
  | 'bed.environmentValues'
  | 'bed.placement.growthStatusValues'
  | 'bed.typeValues'
  | 'gardenInput.categoryValues'
  | 'gardenInput.actionValues'
  | 'gardenInput.dosageMethodValues'
  | 'gardenInput.statusValues'
  | 'plant.calendar.seasonValues'
  | 'plant.quick_facts.wateringFrequencyValues'
  | 'plant.safety.flagValues'
  | 'plant.statusValues'
  | 'plant.filters.booleanValues'
  | 'plant.filters.lifeCycleValues'
  | 'plant.filters.sowingMethodValues'
  | 'plant.filters.lightTypeValues'
  | 'plant.filters.rootSystemValues'
  | 'plant.cultivation.propagation.methodValues'
  | 'plant.cultivation.pruning.pruningTypeValues'
  | 'plant.cultivation.pruning.pruningIntensityValues'
  | 'plant.thermal.milestoneValues'
  | 'plant.thermal.fromEventValues'
  | 'plantRelation.mechanismValues'
  | 'plantRelation.scopeValues'
  | 'plantRelation.appliesViaValues';

export function tValue(group: ValueGroup, value: string): string {
  const path = `${group}.${value}`;
  const translation = lookup(path);

  if (translation === undefined) {
    reportMissingTranslation(path);
    return value;
  }

  return translation;
}
