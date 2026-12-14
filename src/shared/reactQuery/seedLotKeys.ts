export const seedLotKeys = {
  all: (userId: string) => ['seed-lots', userId] as const,
  lists: (userId: string) => [...seedLotKeys.all(userId), 'list'] as const,
  list: <TFilters extends object>(userId: string, filters: TFilters) =>
    [...seedLotKeys.lists(userId), filters] as const,
  detail: (userId: string, id: string) =>
    [...seedLotKeys.all(userId), 'detail', id] as const
};

export const seedLotMutationKeys = {
  all: ['seed-lots', 'mutation'] as const
};
