import type { LocationPermission } from '../Location/Location';
import type { Reminder } from '../Reminder/Reminder';
import type {
  HandoverDirection,
  LOG_SCOPES,
  LOG_TYPES,
  LogAmountUnit,
  LogConcentrationUnit,
  LogFertilizationMethod,
  LogMulchMaterial,
  LogPruningIntensity,
  LogPruningKind,
  LogScope,
  LogSoilMethod,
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
  readonly fromBedId?: string;
  readonly toBedId?: string;
}

export interface RecoveryDetails {
  readonly anomalySlug: string;
}

export interface MulchingDetails {
  readonly material?: LogMulchMaterial;
}

export interface SoilPreparationDetails {
  readonly method?: LogSoilMethod;
}

export interface HandoverDetails {
  readonly direction: HandoverDirection;
}

export interface SeedlingPlantingDetails {
  readonly nursery?: string;
}

export interface WateringWork {
  readonly type: typeof LOG_TYPES.watering;
  readonly details?: WateringDetails;
}

export interface FertilizationWork {
  readonly type: typeof LOG_TYPES.fertilization;
  readonly details: FertilizationDetails;
}

export interface PruningWork {
  readonly type: typeof LOG_TYPES.pruning;
  readonly plantId?: string;
  readonly details?: PruningDetails;
}

export interface HarvestWork {
  readonly type: typeof LOG_TYPES.harvest;
  readonly plantId?: string;
  readonly details?: HarvestDetails;
}

export interface TreatmentWork {
  readonly type: typeof LOG_TYPES.treatment;
  readonly details: TreatmentDetails;
}

export interface RecoveryWork {
  readonly type: typeof LOG_TYPES.recovery;
  readonly details: RecoveryDetails;
}

export interface WeedingWork {
  readonly type: typeof LOG_TYPES.weeding;
}

export interface MulchingWork {
  readonly type: typeof LOG_TYPES.mulching;
  readonly details?: MulchingDetails;
}

export interface StakingWork {
  readonly type: typeof LOG_TYPES.staking;
}

export interface SoilPreparationWork {
  readonly type: typeof LOG_TYPES.soilPreparation;
  readonly details?: SoilPreparationDetails;
}

export type RecordableWork =
  | WateringWork
  | FertilizationWork
  | PruningWork
  | HarvestWork
  | TreatmentWork
  | RecoveryWork
  | WeedingWork
  | MulchingWork
  | StakingWork
  | SoilPreparationWork;

export interface LoggedCrop {
  readonly plantInstanceId: string;
  readonly plantId: string;
}

interface RecordedEntry {
  readonly id: string;
  readonly bedId: string;
  readonly date: string;
  readonly recordedAt: string;
  readonly notes?: string;
  readonly bedName?: string;
  readonly locationId?: string;
  readonly locationName?: string;
  readonly originBedName?: string;
  readonly cropsSnapshot?: readonly LoggedCrop[];
  readonly permission?: LocationPermission;
  readonly recordedBy?: string;
}

export interface TargetedEntry extends RecordedEntry {
  readonly scope: LogScope;
  readonly plantInstanceId?: string;
  readonly plantInstanceIds?: readonly string[];
  readonly cropsSnapshot?: readonly LoggedCrop[];
}

export interface TransplantEntry extends RecordedEntry {
  readonly scope: typeof LOG_SCOPES.instance;
  readonly plantInstanceId: string;
  readonly type: typeof LOG_TYPES.transplant;
  readonly details: TransplantDetails;
}

export interface HandoverEntry extends RecordedEntry {
  readonly scope: typeof LOG_SCOPES.bed | typeof LOG_SCOPES.instance;
  readonly plantInstanceId?: string;
  readonly type: typeof LOG_TYPES.handover;
  readonly details: HandoverDetails;
  readonly bedName: string;
  readonly cropsSnapshot: readonly LoggedCrop[];
  readonly recordedBy: string;
}

interface CropSetEntry extends RecordedEntry {
  readonly scope: typeof LOG_SCOPES.crops;
  readonly plantInstanceIds: readonly string[];
}

export interface SowingEntry extends CropSetEntry {
  readonly type: typeof LOG_TYPES.sowing;
}

export interface ThinningEntry extends CropSetEntry {
  readonly type: typeof LOG_TYPES.thinning;
}

export interface TransplantSetEntry extends CropSetEntry {
  readonly type: typeof LOG_TYPES.transplant;
  readonly details: TransplantDetails;
}

export interface PrickingOutEntry extends CropSetEntry {
  readonly type: typeof LOG_TYPES.prickingOut;
  readonly details: TransplantDetails;
}

export interface SeedlingPlantingEntry extends CropSetEntry {
  readonly type: typeof LOG_TYPES.seedlingPlanting;
  readonly details?: SeedlingPlantingDetails;
}

export type CultivationLogEntry =
  | (TargetedEntry & RecordableWork)
  | TransplantEntry
  | TransplantSetEntry
  | HandoverEntry
  | SowingEntry
  | ThinningEntry
  | PrickingOutEntry
  | SeedlingPlantingEntry;

export interface CultivationLogPageInfo {
  readonly limit: number;
  readonly nextCursor?: string;
}

export interface CultivationLogPage {
  readonly data: readonly CultivationLogEntry[];
  readonly pagination: CultivationLogPageInfo;
}

export interface LogDeletionPreview {
  readonly reopenableReminders: readonly Reminder[];
}
