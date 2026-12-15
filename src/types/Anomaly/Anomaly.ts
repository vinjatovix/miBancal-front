import type {
  GardenInputAction,
  GardenInputCategory
} from '../GardenInput/GardenInput';
import type { Metadata } from '../Metadata';
import type { SupportResource } from '../SupportResource';

export const ANOMALY_CATEGORIES = ['pest', 'disease', 'disorder'] as const;

export type AnomalyCategory = (typeof ANOMALY_CATEGORIES)[number];

export type AnomalyStatus = 'ACTIVE' | 'DELETED';

export interface RemedySummary {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly category: GardenInputCategory;
  readonly actions?: GardenInputAction[];
}

export type RemedyPurpose = 'preventive' | 'curative';

export interface AnomalyRemedy {
  input: string;
  purposes?: RemedyPurpose[];
  resources?: SupportResource[];
}

export interface AnomalyRemedyView {
  readonly input: string | RemedySummary;
  readonly purposes?: RemedyPurpose[];
  readonly resources?: SupportResource[];
}

export function isRemedySummary(
  input: string | RemedySummary
): input is RemedySummary {
  return typeof input === 'object' && input !== null && 'slug' in input;
}

export interface MeanTemperatureBand {
  min?: number;
  max?: number;
}

export interface RiskSeason {
  months: number[];
  meanTemperature: MeanTemperatureBand;
  approximate?: boolean;
  sources?: string[];
}

export interface InfectionCriteria {
  consecutiveDays: number;
  minimumTemperature?: number;
  meanTemperature?: MeanTemperatureBand;
  humidHours?: number;
  minimumPrecipitation?: number;
  approximate?: boolean;
  sources?: string[];
}

export interface RiskSeasonPatch {
  months?: number[];
  meanTemperature?: MeanTemperatureBand;
  approximate?: boolean | null;
  sources?: string[] | null;
}

export interface InfectionCriteriaPatch {
  consecutiveDays?: number;
  minimumTemperature?: number | null;
  meanTemperature?: MeanTemperatureBand | null;
  humidHours?: number | null;
  minimumPrecipitation?: number | null;
  approximate?: boolean | null;
  sources?: string[] | null;
}

export const ANOMALY_TEXT_LIST_FIELDS = [
  'symptoms',
  'damage',
  'causes',
  'affectedCrops',
  'prevention',
  'treatment',
  'naturalEnemies'
] as const;

export type AnomalyTextListField = (typeof ANOMALY_TEXT_LIST_FIELDS)[number];

type AnomalyTextLists = {
  [Field in AnomalyTextListField]?: string[];
};

export interface Anomaly extends AnomalyTextLists {
  id: string;
  version?: number;
  slug: string;
  name: string;
  scientificName?: string;
  category: AnomalyCategory;
  description?: string;
  resources?: SupportResource[];
  confusedWith?: string[];
  remedies?: AnomalyRemedyView[];
  riskSeason?: RiskSeason;
  infectionCriteria?: InfectionCriteria;
  status: AnomalyStatus;
  deletedAt?: string;
  metadata?: Metadata;
}

export type AnomalySummary = Pick<
  Anomaly,
  'slug' | 'name' | 'scientificName' | 'category' | 'status'
>;

export type AnomalyListItem = Pick<
  Anomaly,
  | 'id'
  | 'slug'
  | 'name'
  | 'scientificName'
  | 'category'
  | 'status'
  | 'deletedAt'
  | 'resources'
>;

export interface CreateAnomalyRequest extends AnomalyTextLists {
  id: string;
  slug: string;
  name: string;
  category: AnomalyCategory;
  scientificName?: string;
  description?: string;
  resources?: SupportResource[];
  confusedWith?: string[];
  remedies?: AnomalyRemedy[];
  riskSeason?: RiskSeason;
  infectionCriteria?: InfectionCriteria;
}

type NullableAnomalyTextLists = {
  [Field in AnomalyTextListField]?: string[] | null;
};

export interface UpdateAnomalyRequest extends NullableAnomalyTextLists {
  name?: string;
  category?: AnomalyCategory;
  scientificName?: string | null;
  description?: string | null;
  resources?: SupportResource[] | null;
  confusedWith?: string[] | null;
  remedies?: AnomalyRemedy[] | null;
  riskSeason?: RiskSeasonPatch | null;
  infectionCriteria?: InfectionCriteriaPatch | null;
}
