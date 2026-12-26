import type { InfiniteData } from '@tanstack/react-query';

import type { CultivationLogPage } from '../../../types/CultivationLog/CultivationLogEntry';

export type CachedCultivationLog = InfiniteData<
  CultivationLogPage,
  string | undefined
>;

export function withoutLogEntry(
  cached: CachedCultivationLog | undefined,
  entryId: string
): CachedCultivationLog | undefined {
  if (!cached) return undefined;
  return {
    ...cached,
    pages: cached.pages.map((page) => ({
      ...page,
      data: page.data.filter((entry) => entry.id !== entryId)
    }))
  };
}
