import type { LocationListRequest } from '../../services/locationListQuery';

export const locationKeys = {
  all: (userId: string) => ['locations', userId] as const,
  lists: (userId: string) => [...locationKeys.all(userId), 'list'] as const,
  everyPage: (userId: string) =>
    [...locationKeys.lists(userId), 'everyPage'] as const,
  list: (userId: string, request: LocationListRequest) =>
    [...locationKeys.lists(userId), request] as const,
  detail: (userId: string, id?: string) =>
    [...locationKeys.all(userId), 'detail', id] as const,
  anomalyOutlook: (userId: string, id: string) =>
    [...locationKeys.all(userId), 'anomalyOutlook', id] as const,
  layouts: () => ['locations', 'layout'] as const,
  layout: (id: string) => [...locationKeys.layouts(), id] as const
};
