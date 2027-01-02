export const cultivationLogKeys = {
  all: (userId: string) => ['cultivation-log', userId] as const,
  lists: (userId: string) =>
    [...cultivationLogKeys.all(userId), 'list'] as const,
  list: <TFilters extends object>(userId: string, filters: TFilters) =>
    [...cultivationLogKeys.lists(userId), filters] as const,
  deletionPreview: (userId: string, entryId: string | undefined) =>
    [...cultivationLogKeys.all(userId), 'deletion-preview', entryId] as const,
  plantings: <TRange extends object>(userId: string, range: TRange) =>
    [...cultivationLogKeys.lists(userId), 'plantings', range] as const
};
