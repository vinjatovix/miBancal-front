import { t } from '../../../../i18n/core/t';
import Icon from '../../../../shared/components/Icon/Icon';
import type {
  BedOption,
  CropOption
} from '../../../../shared/utils/gardenLookup';
import { reminderCropsText } from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';

export interface ReminderPlaceProps {
  readonly view: ReminderView;
  readonly bed?: BedOption;
  readonly crops?: readonly CropOption[];
  readonly today: string;
}

const NO_CROPS: readonly CropOption[] = [];

export default function ReminderPlace({
  view,
  bed,
  crops = NO_CROPS,
  today
}: ReminderPlaceProps) {
  return (
    <div className="reminder-card__place">
      <p className="reminder-card__line">
        <Icon name="yard" decorative className="reminder-card__line-icon" />
        <span>{bed?.name ?? t('reminder.card.bedUnavailable')}</span>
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
