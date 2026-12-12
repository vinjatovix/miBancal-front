import type {
  AnomalyCategory,
  AnomalyTextListField,
  RemedyPurpose
} from '../../../../types/Anomaly/Anomaly';
import type {
  ArticleResourceFormItem,
  ImageResourceFormItem,
  VideoResourceFormItem
} from '../../../../shared/types/ResourceFormItem';

export type {
  ArticleResourceFormItem,
  ImageResourceFormItem,
  VideoResourceFormItem
};

export interface SupportResourceFormItem {
  readonly id: string;
  readonly url: string;
  readonly type: 'article' | 'video' | 'image';
  readonly title: string;
  readonly source: string;
}

export interface AnomalyRemedyFormItem {
  readonly id: string;
  readonly input: string;
  readonly purposes: RemedyPurpose[];
  readonly resources: SupportResourceFormItem[];
}

type AnomalyFormTextLists = {
  [Field in AnomalyTextListField]: string;
};

export interface AnomalyFormState extends AnomalyFormTextLists {
  slug: string;
  name: string;
  scientificName: string;
  category: AnomalyCategory | '';
  description: string;
  images: ImageResourceFormItem[];
  videoResources: VideoResourceFormItem[];
  articleResources: ArticleResourceFormItem[];
  confusedWithInput: string;
  remedies: AnomalyRemedyFormItem[];
  hasRiskSeason: boolean;
  riskSeasonMonths: number[];
  riskSeasonTempMin: string;
  riskSeasonTempMax: string;
  riskSeasonApproximate: boolean;
  riskSeasonSources: string;
  hasInfectionCriteria: boolean;
  infectionConsecutiveDays: string;
  infectionMinTemp: string;
  infectionMeanTempMin: string;
  infectionMeanTempMax: string;
  infectionHumidHours: string;
  infectionMinPrecipitation: string;
  infectionApproximate: boolean;
  infectionSources: string;
}

export type AnomalyFormMode = 'create' | 'edit';

export const ANOMALY_NAME_MAX_LENGTH = 200;
export const ANOMALY_TEXT_MAX_LENGTH = 2000;
export const ANOMALY_RESOURCE_URL_MAX_LENGTH = 2048;
export const ANOMALY_CONFUSED_SLUG_MAX_LENGTH = 120;
export const ANOMALY_MAX_RESOURCES = 200;
export const ANOMALY_MAX_CONFUSED_SLUGS = 200;
export const ANOMALY_MAX_REMEDIES = 200;
