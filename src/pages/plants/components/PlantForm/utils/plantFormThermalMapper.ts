import { parseDecimalString } from '../../../../../shared/utils/parseDecimalString';
import type { Plant } from '../../../../../types/Plants/Plant';
import type {
  PlantThermal,
  PlantThermalMilestone,
  UpdatePlantThermal
} from '../../../../../types/Plants/PlantThermal';
import type {
  PlantFormState,
  ThermalFormState,
  ThermalMilestoneFormItem,
  ThermalSourceFormItem
} from '../types';

export function emptyThermalMilestone(
  milestone: ThermalMilestoneFormItem['milestone']
): ThermalMilestoneFormItem {
  return {
    id: crypto.randomUUID(),
    milestone,
    targetGdd: '',
    fromEvent: 'sowing',
    description: '',
    approximate: false
  };
}

export function emptyThermalSource(): ThermalSourceFormItem {
  return { id: crypto.randomUUID(), text: '' };
}

export function emptyThermalForm(): ThermalFormState {
  return {
    baseTemperature: '',
    upperCutoff: '',
    milestones: [emptyThermalMilestone('harvest')],
    sources: []
  };
}

export function thermalToFormState(thermal: PlantThermal): ThermalFormState {
  return {
    baseTemperature: String(thermal.baseTemperature),
    upperCutoff:
      thermal.upperCutoff === undefined ? '' : String(thermal.upperCutoff),
    milestones: thermal.milestones.map((milestone) => ({
      id: crypto.randomUUID(),
      milestone: milestone.milestone,
      targetGdd: String(milestone.targetGdd),
      fromEvent: milestone.fromEvent,
      description: milestone.description ?? '',
      approximate: milestone.approximate === true
    })),
    sources: (thermal.sources ?? []).map((text) => ({
      id: crypto.randomUUID(),
      text
    }))
  };
}

export function parseThermalNumber(value: string): number | undefined {
  const parsed = parseDecimalString(value);
  return parsed === undefined ? undefined : Number(parsed);
}

function normalizeMilestone(
  milestone: PlantThermalMilestone
): PlantThermalMilestone {
  const description = milestone.description?.trim();
  return {
    milestone: milestone.milestone,
    targetGdd: milestone.targetGdd,
    fromEvent: milestone.fromEvent,
    ...(description && { description }),
    ...(milestone.approximate === true && { approximate: true as const })
  };
}

function withOptionalFields(
  base: Pick<PlantThermal, 'baseTemperature' | 'milestones'>,
  upperCutoff: number | undefined,
  sources: string[]
): PlantThermal {
  return {
    ...base,
    ...(upperCutoff !== undefined && { upperCutoff }),
    ...(sources.length > 0 && { sources })
  };
}

export function normalizeThermal(thermal: PlantThermal): PlantThermal {
  return withOptionalFields(
    {
      baseTemperature: thermal.baseTemperature,
      milestones: thermal.milestones.map(normalizeMilestone)
    },
    thermal.upperCutoff,
    (thermal.sources ?? []).map((source) => source.trim())
  );
}

export function toThermalPayload(form: ThermalFormState): PlantThermal {
  return normalizeThermal({
    baseTemperature: Number(form.baseTemperature),
    upperCutoff: parseThermalNumber(form.upperCutoff),
    milestones: form.milestones.map((milestone) => ({
      milestone: milestone.milestone,
      targetGdd: Number(milestone.targetGdd),
      fromEvent: milestone.fromEvent,
      description: milestone.description,
      ...(milestone.approximate && { approximate: true as const })
    })),
    sources: form.sources.map((source) => source.text)
  });
}

function canonicalThermal(thermal: PlantThermal) {
  const normalized = normalizeThermal(thermal);
  return JSON.stringify([
    normalized.baseTemperature,
    normalized.upperCutoff ?? null,
    normalized.sources ?? [],
    normalized.milestones.map((milestone) => [
      milestone.milestone,
      milestone.targetGdd,
      milestone.fromEvent,
      milestone.description ?? null,
      milestone.approximate ?? false
    ])
  ]);
}

export function thermalEquals(
  left: PlantThermal,
  right: PlantThermal
): boolean {
  return canonicalThermal(left) === canonicalThermal(right);
}

export function buildCreateThermal(
  values: PlantFormState
): PlantThermal | undefined {
  return values.thermalEnabled ? toThermalPayload(values.thermal) : undefined;
}

function buildUpdateCutoff(
  payload: PlantThermal,
  original: PlantThermal | undefined
): Pick<UpdatePlantThermal, 'upperCutoff'> {
  if (payload.upperCutoff !== undefined) {
    return { upperCutoff: payload.upperCutoff };
  }
  return original?.upperCutoff === undefined ? {} : { upperCutoff: null };
}

function buildUpdateSources(
  payload: PlantThermal,
  original: PlantThermal | undefined
): Pick<UpdatePlantThermal, 'sources'> {
  if (payload.sources) {
    return { sources: payload.sources };
  }
  return original?.sources?.length ? { sources: null } : {};
}

export function buildUpdateThermal(
  values: PlantFormState,
  originalPlant?: Plant
): UpdatePlantThermal | null | undefined {
  const original = originalPlant?.phenology?.thermal;
  if (!values.thermalEnabled) {
    return original ? null : undefined;
  }
  const payload = toThermalPayload(values.thermal);
  if (original && thermalEquals(payload, original)) {
    return undefined;
  }
  return {
    baseTemperature: payload.baseTemperature,
    milestones: payload.milestones,
    ...buildUpdateCutoff(payload, original),
    ...buildUpdateSources(payload, original)
  };
}
