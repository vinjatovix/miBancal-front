import { isCalendarDate } from '../../../shared/utils/calendarDay';
import type {
  CreateSeedLot,
  SeedLot,
  SeedLotOrigin,
  UpdateSeedLot
} from '../../../types/SeedLot/SeedLot';

export const SEED_LOT_VARIETY_MAX_LENGTH = 100;
export const SEED_LOT_SUPPLIER_MAX_LENGTH = 100;
export const SEED_LOT_SEASON_MAX_LENGTH = 50;
export const SEED_LOT_NOTES_MAX_LENGTH = 1000;

export interface SeedLotFormValues {
  readonly id?: string;
  readonly plantId: string;
  readonly origin: SeedLotOrigin;
  readonly variety: string;
  readonly supplier: string;
  readonly season: string;
  readonly notes: string;
  readonly purchasedAt: string;
  readonly harvestedAt: string;
  readonly expiresAt: string;
}

export type SeedLotFormField = keyof SeedLotFormValues;

export type SeedLotFormErrors = Partial<Record<SeedLotFormField, string>>;

export function initialSeedLotFormValues(lot?: SeedLot): SeedLotFormValues {
  return {
    id: lot?.id,
    plantId: lot?.plantId ?? '',
    origin: lot?.origin ?? 'purchased',
    variety: lot?.variety ?? '',
    supplier: lot?.supplier ?? '',
    season: lot?.season ?? '',
    notes: lot?.notes ?? '',
    purchasedAt: lot?.purchasedAt ?? '',
    harvestedAt: lot?.harvestedAt ?? '',
    expiresAt: lot?.expiresAt ?? ''
  };
}

function validateLength(
  value: string,
  max: number,
  errorKey: string
): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length > max) return errorKey;
  return undefined;
}

function validateDate(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return isCalendarDate(trimmed) ? undefined : 'invalid_date';
}

export function validateSeedLotForm(
  values: SeedLotFormValues,
  isEdit: boolean
): SeedLotFormErrors {
  const errors: SeedLotFormErrors = {};

  if (!isEdit && !values.plantId.trim()) {
    errors.plantId = 'plant_required';
  }

  if (!values.origin) {
    errors.origin = 'origin_required';
  }

  const varietyError = validateLength(
    values.variety,
    SEED_LOT_VARIETY_MAX_LENGTH,
    'variety_too_long'
  );
  if (varietyError) errors.variety = varietyError;

  const supplierError = validateLength(
    values.supplier,
    SEED_LOT_SUPPLIER_MAX_LENGTH,
    'supplier_too_long'
  );
  if (supplierError) errors.supplier = supplierError;

  const seasonError = validateLength(
    values.season,
    SEED_LOT_SEASON_MAX_LENGTH,
    'season_too_long'
  );
  if (seasonError) errors.season = seasonError;

  const notesError = validateLength(
    values.notes,
    SEED_LOT_NOTES_MAX_LENGTH,
    'notes_too_long'
  );
  if (notesError) errors.notes = notesError;

  const purchasedAtError = validateDate(values.purchasedAt);
  if (purchasedAtError) errors.purchasedAt = purchasedAtError;

  const harvestedAtError = validateDate(values.harvestedAt);
  if (harvestedAtError) errors.harvestedAt = harvestedAtError;

  const expiresAtError = validateDate(values.expiresAt);
  if (expiresAtError) errors.expiresAt = expiresAtError;

  return errors;
}

function trimOptional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function buildCreatePayload(values: SeedLotFormValues): CreateSeedLot {
  const variety = trimOptional(values.variety);
  const supplier = trimOptional(values.supplier);
  const season = trimOptional(values.season);
  const notes = trimOptional(values.notes);
  const purchasedAt = trimOptional(values.purchasedAt);
  const harvestedAt = trimOptional(values.harvestedAt);
  const expiresAt = trimOptional(values.expiresAt);

  return {
    id: values.id ?? crypto.randomUUID(),
    plantId: values.plantId.trim(),
    origin: values.origin,
    ...(variety ? { variety } : {}),
    ...(supplier ? { supplier } : {}),
    ...(season ? { season } : {}),
    ...(notes ? { notes } : {}),
    ...(purchasedAt ? { purchasedAt } : {}),
    ...(harvestedAt ? { harvestedAt } : {}),
    ...(expiresAt ? { expiresAt } : {})
  };
}

function compareOptional(
  currentValue: string,
  initialValue: string | undefined
): string | null | undefined {
  const currentTrimmed = currentValue.trim();
  const initialTrimmed = initialValue?.trim() ?? '';
  if (currentTrimmed === initialTrimmed) return undefined;
  return currentTrimmed.length > 0 ? currentTrimmed : null;
}

type OptionalField =
  | 'variety'
  | 'supplier'
  | 'season'
  | 'notes'
  | 'purchasedAt'
  | 'harvestedAt'
  | 'expiresAt';

const OPTIONAL_FIELDS: readonly OptionalField[] = [
  'variety',
  'supplier',
  'season',
  'notes',
  'purchasedAt',
  'harvestedAt',
  'expiresAt'
];

function buildUpdatePayload(
  values: SeedLotFormValues,
  initialLot: SeedLot
): UpdateSeedLot {
  const patch: Record<string, unknown> = {};

  if (values.origin !== initialLot.origin) {
    patch.origin = values.origin;
  }

  for (const field of OPTIONAL_FIELDS) {
    const diff = compareOptional(values[field], initialLot[field]);
    if (diff !== undefined) {
      patch[field] = diff;
    }
  }

  return patch as UpdateSeedLot;
}

export function toCreateSeedLot(values: SeedLotFormValues): CreateSeedLot {
  return buildCreatePayload(values);
}

export function toUpdateSeedLot(
  values: SeedLotFormValues,
  initialLot: SeedLot
): UpdateSeedLot {
  return buildUpdatePayload(values, initialLot);
}

export function buildSeedLotMutationPayload(
  values: SeedLotFormValues,
  initialLot?: SeedLot
): CreateSeedLot | UpdateSeedLot {
  if (!initialLot) {
    return toCreateSeedLot(values);
  }
  return toUpdateSeedLot(values, initialLot);
}
