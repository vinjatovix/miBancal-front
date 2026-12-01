import type { AnomalyCategory } from '../../../../types/Anomaly/Anomaly';
import type {
  ThermalFromEvent,
  ThermalMilestoneName
} from '../../../../types/Plants/PlantThermal';
import type {
  ArticleResourceFormItem,
  VideoResourceFormItem
} from '../../../../shared/types/ResourceFormItem';

export type VideoResourceItem = VideoResourceFormItem;
export type ArticleResourceItem = ArticleResourceFormItem;

export interface PlantFormState {
  primaryName: string;
  aliases: string[];
  scientificName: string;
  familyId: string;

  lifecycle: 'annual' | 'biennial' | 'perennial';
  heightMin: string;
  heightMax: string;
  spreadMin: string;
  spreadMax: string;
  spacingMin: string;
  spacingMax: string;
  edible: boolean | null;
  toxic: boolean | null;
  toxicityNotes: string;

  sowingMonths: number[];
  seedsPerHoleMin: string;
  seedsPerHoleMax: string;
  germinationDaysMin: string;
  germinationDaysMax: string;
  directDepthMin: string;
  directDepthMax: string;
  starterEnabled: boolean;
  starterDepthMin: string;
  starterDepthMax: string;
  floweringMonths: number[];
  pollinationType: string;
  pollinationAgents: string[];
  harvestMonths: number[];
  harvestDescription: string;

  soilPhMin: string;
  soilPhMax: string;
  soilDepthMin: string;
  soilDepthMax: string;
  rootType: string;
  rootDepthMin: string;
  rootDepthMax: string;
  rootSpreadMin: string;
  rootSpreadMax: string;
  wateringFrequency: string;
  wateringConditions: string[];
  lightHoursMin: string;
  lightType: string;
  lightPreference: string;
  strategicBenefits: string[];

  imageUrl: string;
  imageTitle: string;
  imageSource: string;
  videoResources: VideoResourceItem[];
  articleResources: ArticleResourceItem[];

  notes: string[];

  anomalies: string[];

  thermalEnabled: boolean;
  thermal: ThermalFormState;
}

export interface ThermalMilestoneFormItem {
  id: string;
  milestone: ThermalMilestoneName;
  targetGdd: string;
  fromEvent: ThermalFromEvent;
  description: string;
  approximate: boolean;
}

export interface ThermalSourceFormItem {
  id: string;
  text: string;
}

export interface ThermalFormState {
  baseTemperature: string;
  upperCutoff: string;
  milestones: ThermalMilestoneFormItem[];
  sources: ThermalSourceFormItem[];
}

export interface PlantAnomalyFormRow {
  readonly slug: string;
  readonly name?: string;
  readonly category?: AnomalyCategory;
  readonly isRetired: boolean;
  readonly error?: string;
}

export interface PlantFormValidationContext {
  readonly originalAnomalies: readonly string[];
  readonly retiredSlugs: ReadonlySet<string>;
}
