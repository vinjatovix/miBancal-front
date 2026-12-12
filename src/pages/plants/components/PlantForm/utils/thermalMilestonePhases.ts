import {
  THERMAL_MILESTONE_NAMES,
  type ThermalMilestoneName
} from '../../../../../types/Plants/PlantThermal';
import type { ThermalMilestoneFormItem } from '../types';

export function freeMilestoneNames(
  milestones: readonly ThermalMilestoneFormItem[]
): ThermalMilestoneName[] {
  const used = new Set(milestones.map((milestone) => milestone.milestone));
  return THERMAL_MILESTONE_NAMES.filter((name) => !used.has(name));
}

export function phaseOptionsFor(
  milestone: ThermalMilestoneFormItem,
  milestones: readonly ThermalMilestoneFormItem[]
): ThermalMilestoneName[] {
  const free = new Set(freeMilestoneNames(milestones));
  return THERMAL_MILESTONE_NAMES.filter(
    (name) => name === milestone.milestone || free.has(name)
  );
}
