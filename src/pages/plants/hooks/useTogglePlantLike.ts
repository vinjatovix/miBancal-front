import {
  useMutation,
  useQueryClient,
  type QueryKey
} from '@tanstack/react-query';
import { t } from '../../../i18n/core/t';
import { likePlant, unlikePlant } from '../../../services/plantLikes.service';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import {
  rememberLikesTotal,
  writeLikesTotal,
  type LikesTotalChange
} from '../../../shared/reactQuery/plantLikesTotal';
import { useToastActions } from '../../../shared/toast/useToast';
import type { CheckPlantLikeResponse } from '../../../types/Plants/PlantLike';

interface TogglePlantLikeOptions {
  readonly plantId: string;
  readonly userId?: string;
  readonly likesCount: number;
}

interface TogglePlantLikeContext {
  readonly plantId: string;
  readonly likeStateKey: QueryKey;
  readonly previousState?: CheckPlantLikeResponse;
  readonly total?: LikesTotalChange;
}

export function useTogglePlantLike({
  plantId,
  userId,
  likesCount
}: TogglePlantLikeOptions) {
  const queryClient = useQueryClient();
  const { showErrorToast } = useToastActions();
  const likeStateKey = plantKeys.likeState(plantId, userId);

  return useMutation<void, unknown, boolean, TogglePlantLikeContext>({
    mutationFn: async (liked) => {
      await (liked ? likePlant(plantId) : unlikePlant(plantId));
    },
    onMutate: async (liked) => {
      await queryClient.cancelQueries({ queryKey: likeStateKey, exact: true });

      const previousState =
        queryClient.getQueryData<CheckPlantLikeResponse>(likeStateKey);
      queryClient.setQueryData<CheckPlantLikeResponse>(likeStateKey, { liked });
      if (!previousState) return { plantId, likeStateKey };

      const next = Math.max(0, likesCount + (liked ? 1 : -1));
      writeLikesTotal(queryClient, plantId, next);
      return {
        plantId,
        likeStateKey,
        previousState,
        total: { previous: likesCount, next }
      };
    },
    onSuccess: async (_data, liked, context) => {
      const { plantId: likedPlantId, total } = context;
      if (total) {
        writeLikesTotal(queryClient, likedPlantId, total.next);
        rememberLikesTotal(queryClient, likedPlantId, total);
      }
      await queryClient.cancelQueries({
        queryKey: context.likeStateKey,
        exact: true
      });
      queryClient.setQueryData<CheckPlantLikeResponse>(context.likeStateKey, {
        liked
      });
    },
    onError: (_error, _liked, context) => {
      showErrorToast(t('plantLikeButton.error'));
      if (!context) return;
      if (context.total) {
        writeLikesTotal(queryClient, context.plantId, context.total.previous);
      }
      if (context.previousState) {
        queryClient.setQueryData(context.likeStateKey, context.previousState);
      } else {
        void queryClient.resetQueries({
          queryKey: context.likeStateKey,
          exact: true
        });
      }
    }
  });
}
