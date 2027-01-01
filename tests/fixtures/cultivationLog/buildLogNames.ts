import { LOG_GARDEN_STATUSES } from '../../../src/pages/cultivationLog/utils/logGarden';
import type {
  LogCatalog,
  LogNames
} from '../../../src/pages/cultivationLog/utils/logNames';
import type { AnomalySummary } from '../../../src/types/Anomaly/Anomaly';
import type { GardenInputSummary } from '../../../src/types/GardenInput/GardenInput';
import { buildAnomalySummary } from '../anomalies/buildAnomalySummary';
import { buildLogIndex, LOG_PLANTS } from './buildLogGarden';

export function buildLogCatalog<T extends { readonly slug: string }>(
  items: readonly T[],
  overrides: Partial<LogCatalog<T>> = {}
): LogCatalog<T> {
  return {
    items,
    bySlug: new Map(items.map((item) => [item.slug, item])),
    isLoading: false,
    error: null,
    retry: () => undefined,
    ...overrides
  };
}

export const NETTLE: GardenInputSummary = {
  slug: 'purin-ortiga',
  name: 'Purín de ortiga',
  status: 'active'
};

export function buildGardenInputCatalog(
  overrides: Partial<LogCatalog<GardenInputSummary>> = {}
): LogCatalog<GardenInputSummary> {
  return buildLogCatalog([NETTLE], overrides);
}

export function buildAnomalyCatalog(
  overrides: Partial<LogCatalog<AnomalySummary>> = {}
): LogCatalog<AnomalySummary> {
  return buildLogCatalog([buildAnomalySummary()], overrides);
}

export function buildLogNames(overrides: Partial<LogNames> = {}): LogNames {
  const { bedsById, cropsById } = buildLogIndex();
  return {
    bedsById,
    cropsById,
    plantsById: LOG_PLANTS,
    bedsStatus: LOG_GARDEN_STATUSES.success,
    areSharedBedsLoading: false,
    areCropsLoading: false,
    arePlantsLoading: false,
    gardenInputs: buildGardenInputCatalog(),
    anomalies: buildAnomalyCatalog(),
    ...overrides
  };
}
