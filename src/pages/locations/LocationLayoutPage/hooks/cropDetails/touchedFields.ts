import type { CorrectedField } from '../layoutPlantingDraftCorrections';
import type { OriginEdit } from './originEditTypes';

export type TypedField = Exclude<CorrectedField, 'sownHere' | 'boughtSeedling'>;

export type TouchedFields = Partial<Record<TypedField, string>> & {
  readonly origin?: OriginEdit;
};
