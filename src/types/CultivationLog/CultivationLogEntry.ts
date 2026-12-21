import type {
  LogAmountUnit,
  LogConcentrationUnit,
  LogFertilizationMethod,
  LogPruningIntensity,
  LogPruningKind,
  LogScope,
  LogTreatmentTarget
} from './cultivationLogValues';

export interface CatalogProduct {
  readonly gardenInputSlug: string;
}

export interface NamedProduct {
  readonly name: string;
}

export type LoggedProduct = CatalogProduct | NamedProduct;

export interface LoggedAmount {
  readonly value: number;
  readonly unit: LogAmountUnit;
}

export interface LoggedConcentration {
  readonly value: number;
  readonly unit: LogConcentrationUnit;
}

export interface WateringDetails {
  readonly amountLiters?: number;
}

export interface FertilizationDetails {
  readonly product: LoggedProduct;
  readonly method: LogFertilizationMethod;
  readonly amount?: LoggedAmount;
  readonly concentration?: LoggedConcentration;
}

export interface PruningDetails {
  readonly kind?: LogPruningKind;
  readonly intensity?: LogPruningIntensity;
}

export interface HarvestDetails {
  readonly yieldGrams?: number;
}

export interface TreatmentDetails {
  readonly target: LogTreatmentTarget;
  readonly product: LoggedProduct;
  readonly amount?: LoggedAmount;
  readonly concentration?: LoggedConcentration;
  readonly anomalySlug?: string;
}

export interface TransplantDetails {
  readonly fromBedId: string;
  readonly toBedId: string;
}

export interface RecoveryDetails {
  readonly anomalySlug: string;
}

export interface WateringWork {
  readonly type: 'watering';
  readonly details?: WateringDetails;
}

export interface FertilizationWork {
  readonly type: 'fertilization';
  readonly details: FertilizationDetails;
}

export interface PruningWork {
  readonly type: 'pruning';
  readonly plantId?: string;
  readonly details?: PruningDetails;
}

export interface HarvestWork {
  readonly type: 'harvest';
  readonly plantId?: string;
  readonly details?: HarvestDetails;
}

export interface TreatmentWork {
  readonly type: 'treatment';
  readonly details: TreatmentDetails;
}

export interface RecoveryWork {
  readonly type: 'recovery';
  readonly details: RecoveryDetails;
}

export type RecordableWork =
  | WateringWork
  | FertilizationWork
  | PruningWork
  | HarvestWork
  | TreatmentWork
  | RecoveryWork;

interface RecordedEntry {
  readonly id: string;
  readonly bedId: string;
  readonly date: string;
  readonly recordedAt: string;
  readonly notes?: string;
}

interface TargetedEntry extends RecordedEntry {
  readonly scope: LogScope;
  readonly plantInstanceId?: string;
}

export interface TransplantEntry extends RecordedEntry {
  readonly scope: 'instance';
  readonly plantInstanceId: string;
  readonly type: 'transplant';
  readonly details: TransplantDetails;
}

export type CultivationLogEntry =
  (TargetedEntry & RecordableWork) | TransplantEntry;

export interface CultivationLogPageInfo {
  readonly limit: number;
  readonly nextCursor?: string;
}

export interface CultivationLogPage {
  readonly data: readonly CultivationLogEntry[];
  readonly pagination: CultivationLogPageInfo;
}
