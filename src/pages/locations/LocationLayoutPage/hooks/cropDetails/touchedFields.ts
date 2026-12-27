import type { CorrectedField } from '../layoutPlantingDraftCorrections';
import type { SeedlingEdit } from './seedlingEdit';

export type TypedField = Exclude<CorrectedField, 'boughtSeedling'>;

export type TouchedFields = Partial<Record<TypedField, string>> & {
  readonly boughtSeedling?: SeedlingEdit;
};
