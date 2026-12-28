import { t } from '../../../../i18n/core/t';
import Icon from '../../../../shared/components/Icon/Icon';
import type {
  BedOption,
  CropOption
} from '../../../../shared/utils/gardenLookup';
import { bedInLocation } from '../../../../shared/utils/gardenSharing';
import { reminderCropsText } from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';

export interface ReminderPlaceProps {
  readonly view: ReminderView;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly areSharedNamesLoading?: boolean;
  readonly today: string;
}

const NO_CROPS: readonly CropOption[] = [];

function bedText(
  view: ReminderView,
  bed: BedOption | undefined,
  isLoading: boolean
): string {
  if (!bed && isLoading) return t('reminder.card.namesLoading');
  const name = bed?.name ?? t('reminder.card.bedUnavailable');
  return view.sharingBadge
    ? bedInLocation(name, bed?.locationName ?? view.locationName)
    : name;
}

function cropsText(
  view: ReminderView,
  crops: readonly CropOption[],
  today: string,
  isLoading: boolean
): string {
  const areNamed =
    crops.length === view.plantInstanceIds.length &&
    crops.every((crop) => crop.plantName !== undefined);
  return isLoading && !areNamed
    ? t('reminder.card.namesLoading')
    : reminderCropsText(view, crops, today);
}

export default function ReminderPlace({
  view,
  bed,
  crops = NO_CROPS,
  areSharedNamesLoading = false,
  today
}: ReminderPlaceProps) {
  const isLoading = areSharedNamesLoading && view.sharingBadge !== undefined;

  return (
    <div className="reminder-card__place">
      <p className="reminder-card__line">
        <Icon name="yard" decorative className="reminder-card__line-icon" />
        <span>{bedText(view, bed, isLoading)}</span>
      </p>
      {view.scope === 'crops' && (
        <p className="reminder-card__line">
          <Icon name="eco" decorative className="reminder-card__line-icon" />
          <span>{cropsText(view, crops, today, isLoading)}</span>
        </p>
      )}
    </div>
  );
}
