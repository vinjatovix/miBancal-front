export interface BedListFilters {
  readonly locationId?: string;
}

function bedListWithCropsKey(userId: string) {
  return [
    ...bedKeys.lists(userId),
    { include: 'location,plantInstances' }
  ] as const;
}

export const bedKeys = {
  all: (userId: string) => ['beds', userId] as const,
  lists: (userId: string) => [...bedKeys.all(userId), 'list'] as const,
  list: (userId: string, filters?: BedListFilters) =>
    [...bedKeys.lists(userId), filters ?? {}] as const,
  withCrops: (userId: string, locationId?: string) =>
    locationId
      ? ([...bedListWithCropsKey(userId), { locationId }] as const)
      : bedListWithCropsKey(userId),
  withLocation: (userId: string) =>
    [...bedKeys.lists(userId), { include: 'location' }] as const,
  details: (userId: string) => [...bedKeys.all(userId), 'detail'] as const,
  detail: (userId: string, id: string) =>
    [...bedKeys.details(userId), id] as const
};
