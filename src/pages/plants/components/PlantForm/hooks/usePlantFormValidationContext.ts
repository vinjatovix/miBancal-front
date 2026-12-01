import { useMemo } from 'react';

import { usePlantAnomalySummaries } from '../../../hooks/usePlantAnomalySummaries';
import type { PlantFormValidationContext } from '../types';
import { findRetiredSlugs } from '../utils/plantFormAnomalyMapper';

const NO_RETIRED_SLUGS: ReadonlySet<string> = new Set();

export function usePlantFormValidationContext(
  originalAnomalies: readonly string[]
): PlantFormValidationContext {
  const { data } = usePlantAnomalySummaries(originalAnomalies);

  return useMemo(
    () => ({
      originalAnomalies,
      retiredSlugs: data
        ? findRetiredSlugs(originalAnomalies, data)
        : NO_RETIRED_SLUGS
    }),
    [originalAnomalies, data]
  );
}
