import { sortedUniqueIds } from '../shared/utils/sortedUniqueIds';

export const BATCH_READ_MAX_IDS = 100;

const FIRST_PAGE = 1;

export interface BatchReadPage<T> {
  readonly data: readonly T[];
  readonly pagination: { readonly totalPages: number };
}

export type BatchGroup = readonly string[];

export function toBatchGroups(ids: readonly string[]): readonly BatchGroup[] {
  const sorted = sortedUniqueIds(ids.filter((id) => id.trim() !== ''));
  return Array.from(
    { length: Math.ceil(sorted.length / BATCH_READ_MAX_IDS) },
    (_, index) =>
      sorted.slice(index * BATCH_READ_MAX_IDS, (index + 1) * BATCH_READ_MAX_IDS)
  );
}

function pagesAfterFirst(totalPages: number): readonly number[] {
  return Array.from(
    { length: Math.max(totalPages - FIRST_PAGE, 0) },
    (_, index) => FIRST_PAGE + index + 1
  );
}

export async function readAllPages<T>(
  readPage: (page: number) => Promise<BatchReadPage<T>>
): Promise<readonly T[]> {
  const firstPage = await readPage(FIRST_PAGE);
  const otherPages = await Promise.all(
    pagesAfterFirst(firstPage.pagination.totalPages).map((page) =>
      readPage(page)
    )
  );
  return [firstPage, ...otherPages].flatMap((page) => page.data);
}

export function uniqueById<T extends { readonly id: string }>(
  items: readonly T[]
): readonly T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export async function readAllInBatches<T extends { readonly id: string }>(
  ids: readonly string[],
  readPage: (group: BatchGroup, page: number) => Promise<BatchReadPage<T>>
): Promise<readonly T[]> {
  const groups = await Promise.all(
    toBatchGroups(ids).map((group) =>
      readAllPages((page) => readPage(group, page))
    )
  );
  return uniqueById(groups.flat());
}
