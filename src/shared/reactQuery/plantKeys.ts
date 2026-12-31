import type { PlantListRequest } from '../../services/plantListQuery';

export type PlantRoleScope = 'admin' | 'public';

export const plantKeys = {
  all: ['plants'] as const,
  lists: () => [...plantKeys.all, 'list'] as const,
  details: () => [...plantKeys.all, 'detail'] as const,
  list: (request: PlantListRequest, scope?: PlantRoleScope) =>
    scope !== undefined
      ? ([...plantKeys.lists(), request, scope] as const)
      : ([...plantKeys.lists(), request] as const),
  detail: (id?: string, scope?: PlantRoleScope) =>
    scope !== undefined
      ? ([...plantKeys.details(), id, scope] as const)
      : ([...plantKeys.details(), id] as const),
  family: (familyId?: string, scope?: PlantRoleScope) =>
    scope !== undefined
      ? ([...plantKeys.all, 'family', familyId, scope] as const)
      : ([...plantKeys.all, 'family', familyId] as const),
  byIds: (ids: readonly string[], scope: PlantRoleScope) =>
    [...plantKeys.all, 'byIds', ids, scope] as const,
  summariesByIds: (ids: readonly string[], scope: PlantRoleScope) =>
    [...plantKeys.all, 'summariesByIds', ids, scope] as const,
  likeState: (plantId: string, userId?: string) =>
    userId !== undefined
      ? ([...plantKeys.all, 'likeState', plantId, userId] as const)
      : ([...plantKeys.all, 'likeState', plantId] as const),
  likesTotal: (plantId: string) =>
    [...plantKeys.all, 'likesTotal', plantId] as const
};
