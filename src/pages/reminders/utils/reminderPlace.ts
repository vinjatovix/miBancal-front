import { t } from '../../../i18n/core/t';
import type { BedOption, CropOption } from '../../../shared/utils/gardenLookup';
import { bedInLocation } from '../../../shared/utils/gardenSharing';
import { reminderCropsText } from './reminderTexts';
import type { ReminderView } from './reminderView';

export interface ReminderPlace {
  readonly view: ReminderView;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly areSharedNamesLoading?: boolean;
  readonly today: string;
}

export interface ReminderPlaceTexts {
  readonly bed: string;
  readonly crops?: string;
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

export function reminderPlaceTexts({
  view,
  bed,
  crops = NO_CROPS,
  areSharedNamesLoading = false,
  today
}: ReminderPlace): ReminderPlaceTexts {
  const isLoading = areSharedNamesLoading && view.sharingBadge !== undefined;
  return {
    bed: bedText(view, bed, isLoading),
    ...(view.scope === 'crops'
      ? { crops: cropsText(view, crops, today, isLoading) }
      : {})
  };
}
