import type { AnomalyCategory } from '../../../types/Anomaly/Anomaly';
import type { LogTreatmentTarget } from '../../../types/CultivationLog/cultivationLogValues';

const TARGETS_BY_CATEGORY: Readonly<
  Record<AnomalyCategory, readonly LogTreatmentTarget[]>
> = {
  pest: ['pest'],
  disease: ['fungus', 'disease'],
  disorder: ['pest', 'fungus', 'disease']
};

function isKnownCategory(category: string): category is AnomalyCategory {
  return Object.hasOwn(TARGETS_BY_CATEGORY, category);
}

export function fitsTarget(
  category: string | undefined,
  target: LogTreatmentTarget
): boolean {
  if (category === undefined || !isKnownCategory(category)) return false;
  return TARGETS_BY_CATEGORY[category].includes(target);
}
