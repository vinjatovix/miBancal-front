export const cultivationLogKeys = {
  all: (userId: string) => ['cultivation-log', userId] as const,
  lists: (userId: string) =>
    [...cultivationLogKeys.all(userId), 'list'] as const,
  list: <TFilters extends object>(userId: string, filters: TFilters) =>
    [...cultivationLogKeys.lists(userId), filters] as const
};
