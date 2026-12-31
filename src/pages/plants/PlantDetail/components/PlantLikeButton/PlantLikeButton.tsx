import { useLocation } from 'react-router-dom';
import { useReportedNavigate } from '../../../../../shared/observability/useReportedNavigate';

import { t } from '../../../../../i18n/core/t';
import Icon from '../../../../../shared/components/Icon/Icon';
import { useToastActions } from '../../../../../shared/toast/useToast';
import { usePlantLike } from '../../../hooks/usePlantLike';
import { useTogglePlantLike } from '../../../hooks/useTogglePlantLike';

import './plantLikeButton.css';

interface PlantLikeButtonProps {
  readonly plantId: string;
  readonly userId?: string;
  readonly likesCount: number;
}

function resolvePlantLikeAriaLabel(liked: boolean, likesCount: number): string {
  if (likesCount === 0) return t('plantLikeButton.aria_label_zero');
  return t(
    liked
      ? 'plantLikeButton.aria_label_count_pressed'
      : 'plantLikeButton.aria_label_count_unpressed',
    { count: likesCount }
  );
}

export function PlantLikeButton({
  plantId,
  userId,
  likesCount
}: PlantLikeButtonProps) {
  const navigate = useReportedNavigate('plant-like-button');
  const location = useLocation();
  const { data, isLoading } = usePlantLike(plantId, userId);
  const liked = data?.liked ?? false;
  const shownTotal = liked ? Math.max(1, likesCount) : likesCount;
  const { mutate, isPending } = useTogglePlantLike({
    plantId,
    userId,
    likesCount: shownTotal
  });
  const { dismissAll } = useToastActions();

  const handleClick = () => {
    if (!userId) {
      navigate('/login', {
        state: {
          from: location,
          scrollY: typeof window !== 'undefined' ? window.scrollY : 0
        }
      });
      return;
    }
    dismissAll();
    mutate(!liked);
  };

  const ariaLabel = resolvePlantLikeAriaLabel(liked, shownTotal);

  return (
    <button
      className="plant-like-button"
      onClick={handleClick}
      disabled={isPending || isLoading}
      aria-pressed={liked}
      aria-label={ariaLabel}
    >
      <Icon
        name={liked ? 'thumb_up_filled' : 'thumb_up'}
        className="plant-like-button__icon"
        decorative
      />
      {shownTotal > 0 ? shownTotal : t('plantLikeButton.be_first_to_like')}
    </button>
  );
}
