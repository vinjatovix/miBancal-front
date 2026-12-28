import { t } from '../../../../i18n/core/t';
import Icon from '../../../../shared/components/Icon/Icon';
import type {
  BedOption,
  CropOption
} from '../../../../shared/utils/gardenLookup';
import { bedOptionLabel, reminderCropsText } from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';

export interface ReminderPlaceProps {
  readonly view: ReminderView;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly today: string;
}

const NO_CROPS: readonly CropOption[] = [];

function formatBedText(bed?: BedOption, isShared?: boolean): string {
  if (!bed) return t('reminder.card.bedUnavailable');
  if (isShared && bed.locationName) return bedOptionLabel(bed);
  return bed.name;
}

export default function ReminderPlace({
  view,
  bed,
  crops = NO_CROPS,
  today
}: ReminderPlaceProps) {
  const bedText = formatBedText(bed, Boolean(view.sharingBadge));

  return (
    <div className="reminder-card__place">
      <p className="reminder-card__line">
        <Icon name="yard" decorative className="reminder-card__line-icon" />
        <span>{bedText}</span>
      </p>
      {view.scope === 'crops' && (
        <p className="reminder-card__line">
          <Icon name="eco" decorative className="reminder-card__line-icon" />
          <span>{reminderCropsText(view, crops, today)}</span>
        </p>
      )}
    </div>
  );
}
