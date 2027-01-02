import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/reminderCompletion';
import { ApiError } from '../../../shared/errors/ApiError';
import { parseQuantity } from '../../../shared/utils/parseQuantity';
import type { CropOption } from '../../../shared/utils/gardenLookup';
import { LOG_SCOPES } from '../../../types/CultivationLog/cultivationLogValues';
import {
  REMINDER_SCOPES,
  REMINDER_TYPES
} from '../../../types/Reminder/Reminder';
import type {
  CompletedWork,
  CompleteReminderRequest,
  HarvestedSpecies
} from '../../../types/Reminder/ReminderCompletion';
import { workOf } from '../../cultivationLog/utils/buildLogRequest';
import {
  LOG_WRITE_FAILURE_KINDS,
  mapCultivationLogWriteError
} from '../../cultivationLog/utils/cultivationLogWriteErrors';
import {
  initialLogFormValues,
  type LogFormValues
} from '../../cultivationLog/utils/logForm';
import {
  validateWork,
  type LogFieldError,
  type LogFormErrors
} from '../../cultivationLog/utils/validateLogForm';
import type { ReminderView } from './reminderView';

export interface SpeciesChoice {
  readonly plantId: string;
  readonly name?: string;
}

export interface HarvestRow {
  readonly isPicked: boolean;
  readonly kilos: string;
}

export type HarvestRows = Readonly<Record<string, HarvestRow>>;

export interface CompletionFormErrors {
  readonly work: LogFormErrors;
  readonly species: Readonly<Record<string, LogFieldError>>;
  readonly noSpecies: boolean;
}

export const NO_COMPLETION_ERRORS: CompletionFormErrors = {
  work: {},
  species: {},
  noSpecies: false
};

export const GRAMS_PER_KILO = 1000;
const UNPICKED: HarvestRow = { isPicked: false, kilos: '' };
const SERVER_SPECIES_KEY = /^harvests\.(\d+)\.(plantId|yieldGrams)$/;

export function completionValues(today: string): LogFormValues {
  return { ...initialLogFormValues(today), scope: LOG_SCOPES.crops };
}

export function speciesOfReminder(
  view: Pick<ReminderView, 'scope' | 'bedId' | 'plantInstanceIds'>,
  cropsById: ReadonlyMap<string, CropOption>,
  date: string
): readonly SpeciesChoice[] {
  const ids = new Set(view.plantInstanceIds);
  const crops = [...cropsById.values()].filter(
    (crop) =>
      crop.enteredAt <= date &&
      (view.scope === REMINDER_SCOPES.bed
        ? crop.bedId === view.bedId && crop.isLiving
        : ids.has(crop.id))
  );
  const byPlant = new Map(
    crops.map(({ plantId, plantName }) => [
      plantId,
      { plantId, name: plantName }
    ])
  );
  return [...byPlant.values()].sort((left, right) =>
    (left.name ?? '').localeCompare(right.name ?? '', 'es')
  );
}

export function withRecordedSpecies(
  species: readonly SpeciesChoice[],
  recordedIds: readonly string[],
  nameOf: (plantId: string) => string | undefined
): readonly SpeciesChoice[] {
  const offered = new Set(species.map(({ plantId }) => plantId));
  return [
    ...species,
    ...recordedIds
      .filter((plantId) => !offered.has(plantId))
      .map((plantId) => ({ plantId, name: nameOf(plantId) }))
  ];
}

export function harvestRowOf(
  rows: HarvestRows,
  plantId: string,
  species: readonly SpeciesChoice[]
): HarvestRow {
  return rows[plantId] ?? { ...UNPICKED, isPicked: species.length === 1 };
}

function pickedSpecies(
  rows: HarvestRows,
  species: readonly SpeciesChoice[]
): readonly (SpeciesChoice & HarvestRow)[] {
  return species
    .map((choice) => ({
      ...choice,
      ...harvestRowOf(rows, choice.plantId, species)
    }))
    .filter(({ isPicked }) => isPicked);
}

function harvestedOf(
  rows: HarvestRows,
  species: readonly SpeciesChoice[]
): readonly HarvestedSpecies[] {
  return pickedSpecies(rows, species).map(({ plantId, kilos }) => {
    const parsed = parseQuantity(kilos);
    return parsed.status === 'valid'
      ? { plantId, yieldGrams: Math.round(parsed.value * GRAMS_PER_KILO) }
      : { plantId };
  });
}

export interface CompletionFormInput {
  readonly type: CompletedWork['type'];
  readonly values: LogFormValues;
  readonly rows: HarvestRows;
  readonly species: readonly SpeciesChoice[];
}

export function completionErrors(
  { type, values, rows, species }: CompletionFormInput,
  today: string
): CompletionFormErrors {
  const isHarvest = type === REMINDER_TYPES.harvest;
  const picked = isHarvest ? pickedSpecies(rows, species) : [];
  return {
    work: validateWork(type, values, today),
    noSpecies: isHarvest && picked.length === 0,
    species: Object.fromEntries(
      picked.flatMap(({ plantId, kilos }) => {
        const parsed = parseQuantity(kilos);
        if (parsed.status === 'invalid') return [[plantId, parsed.error]];
        const isTooLittle =
          parsed.status === 'valid' &&
          Math.round(parsed.value * GRAMS_PER_KILO) === 0;
        return isTooLittle ? [[plantId, 'invalidQuantity' as const]] : [];
      })
    )
  };
}

export function hasCompletionErrors(errors: CompletionFormErrors): boolean {
  return (
    errors.noSpecies ||
    Object.keys(errors.work).length > 0 ||
    Object.keys(errors.species).length > 0
  );
}

export function completionRequest({
  type,
  values,
  rows,
  species
}: CompletionFormInput): CompleteReminderRequest {
  const notes = values.notes.trim();
  const common = { date: values.date, ...(notes ? { notes } : {}) };
  return type === REMINDER_TYPES.harvest
    ? { type, harvests: harvestedOf(rows, species), ...common }
    : { ...workOf(type, values), ...common };
}

function refusedSpecies(
  serverErrors: Readonly<Record<string, string>>,
  request: CompleteReminderRequest
): Readonly<Record<string, LogFieldError>> {
  if (request.type !== REMINDER_TYPES.harvest) return {};
  return Object.fromEntries(
    Object.keys(serverErrors).flatMap((key) => {
      const [, index, field] = SERVER_SPECIES_KEY.exec(key) ?? [];
      const harvest = index ? request.harvests[Number(index)] : undefined;
      if (!harvest) return [];
      const error: LogFieldError =
        field === 'yieldGrams'
          ? 'invalidQuantity'
          : { server: t('reminderCompletion.form.errors.refusedSpecies') };
      return [[harvest.plantId, error]];
    })
  );
}

export function refusedCompletionErrors(
  error: unknown,
  request: CompleteReminderRequest
): CompletionFormErrors | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const failure = mapCultivationLogWriteError(error, {
    scope: LOG_SCOPES.crops,
    type: request.type
  });
  if (failure.kind !== LOG_WRITE_FAILURE_KINDS.invalid) return undefined;
  const { date, ...work } = failure.errors;
  const errors: CompletionFormErrors = {
    work: date
      ? {
          ...work,
          date: { server: t('reminderCompletion.form.errors.refusedDay') }
        }
      : work,
    species: refusedSpecies(error.errors ?? {}, request),
    noSpecies: false
  };
  return hasCompletionErrors(errors) ? errors : undefined;
}
