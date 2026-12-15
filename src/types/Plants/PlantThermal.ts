export const THERMAL_MILESTONE_NAMES = [
  'harvest',
  'flowering',
  'maturity'
] as const;

export const THERMAL_FROM_EVENTS = ['sowing', 'transplant'] as const;

export type ThermalMilestoneName = (typeof THERMAL_MILESTONE_NAMES)[number];

export type ThermalFromEvent = (typeof THERMAL_FROM_EVENTS)[number];

export interface PlantThermalMilestone {
  milestone: ThermalMilestoneName;
  targetGdd: number;
  fromEvent: ThermalFromEvent;
  description?: string;
  approximate?: true;
}

export interface PlantThermal {
  baseTemperature: number;
  upperCutoff?: number;
  milestones: PlantThermalMilestone[];
  sources?: string[];
}

export interface UpdatePlantThermal {
  baseTemperature?: number;
  upperCutoff?: number | null;
  milestones?: PlantThermalMilestone[];
  sources?: string[] | null;
}

export const THERMAL_BASE_MIN = -5;
export const THERMAL_BASE_MAX = 35;
export const THERMAL_CUTOFF_MAX = 50;
export const THERMAL_MAX_MILESTONES = 3;
export const THERMAL_MAX_SOURCES = 200;
export const THERMAL_TEXT_MAX_LENGTH = 2000;
