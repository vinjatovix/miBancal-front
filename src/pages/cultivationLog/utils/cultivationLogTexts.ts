import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import {
  calendarDaysBetween,
  formatCalendarDay,
  formatCalendarDayLong
} from '../../../shared/utils/calendarDay';
import { formatSharedBedOption } from '../../../shared/utils/gardenSharing';
import type { BedOption } from '../../../shared/utils/gardenLookup';
import {
  isBedMoveLogType,
  isLogType,
  LOG_SCOPES,
  LOG_TYPES,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { taskTypeKey } from '../../journal/utils/taskTypes';
import {
  UNKNOWN_LOG_VALUE,
  type Known,
  type LogEntryView
} from './logEntryView';
import type { LogHandover } from './logHandover';
import type { LogCrop, LogCropGroup, NameState } from './logGarden';
import { cropSetSubjectText } from './logCropSet';
import { bedNameText, joinedText, nameText, speciesText } from './logNameTexts';

function plantNameText(
  crop: Pick<LogCrop, 'plantName' | 'variety'>
): readonly (string | undefined)[] {
  return [
    crop.plantName ?? t('cultivationLog.entry.plantUnavailable'),
    crop.variety
  ];
}

function sownAtText(crop: LogCrop, today: string): string {
  return t('cultivationLog.entry.sownAt', {
    date: formatCalendarDay(crop.sownAt, today)
  });
}

export function cropLabel(crop: LogCrop, today: string): string {
  return joinedText([...plantNameText(crop), sownAtText(crop, today)]);
}

export function cropText(state: NameState<LogCrop>, today: string): string {
  return nameText(
    state,
    (crop) => cropLabel(crop, today),
    'cultivationLog.entry.cropUnavailable'
  );
}

export function logBedOptionLabel(bed: BedOption): string {
  return formatSharedBedOption(bed);
}

export function cropGroupText(
  group: LogCropGroup,
  today: string,
  bedName?: string
): string {
  const [first, ...others] = group.crops;
  const detail =
    others.length === 0
      ? sownAtText(first, today)
      : t('cultivationLog.picker.plantCount', {
          count: String(group.crops.length)
        });
  return joinedText([...plantNameText(group), detail, bedName]);
}

export function plantOptionText(
  crop: LogCrop,
  position: number,
  today: string
): string {
  return t('cultivationLog.picker.plantOption', {
    number: String(position),
    date: formatCalendarDay(crop.sownAt, today)
  });
}

export function logTypeText(type: Known<LogType>): string {
  return t(isLogType(type) ? taskTypeKey(type) : 'cultivationLog.type.unknown');
}

export function logDayTitle(date: string, today: string): string {
  const daysAgo = calendarDaysBetween(date, today);
  if (daysAgo === 0) return t('cultivationLog.day.today');
  if (daysAgo === 1) return t('cultivationLog.day.yesterday');
  return formatCalendarDayLong(date, today);
}

export function logSubjectName(
  view: Pick<LogEntryView, 'scope' | 'crop' | 'species' | 'cropsCount'>
): string | undefined {
  if (view.scope === UNKNOWN_LOG_VALUE)
    return t('cultivationLog.entry.unavailable');
  if (view.scope === LOG_SCOPES.crops) {
    return cropSetSubjectText(view.species, view.cropsCount);
  }
  if (view.crop) {
    return nameText(
      view.crop,
      (crop) => plantNameText(crop).filter(Boolean).join(' '),
      'cultivationLog.entry.cropUnavailable'
    );
  }
  return view.species ? speciesText(view.species) : undefined;
}

export function handoverText({ sentence, itemName }: LogHandover): string {
  return sentence ?? itemName;
}

export function logEntryName(view: LogEntryView): string {
  const { handover } = view;
  return [
    logTypeText(view.type),
    handover ? handoverText(handover) : logSubjectName(view),
    handover?.isWholeBed ? undefined : bedNameText(view.bed)
  ]
    .filter(Boolean)
    .join(', ');
}

export interface LogSentenceKeys {
  readonly onCrop: I18nKey;
  readonly onBed: I18nKey;
  readonly onHandedBed: I18nKey;
}

export const DELETE_BUTTON_KEYS: LogSentenceKeys = {
  onCrop: 'cultivationLog.entry.deleteOnCrop',
  onBed: 'cultivationLog.entry.deleteOnBed',
  onHandedBed: 'cultivationLog.entry.deleteOnHandedBed'
};

export const DELETE_SUMMARY_KEYS: LogSentenceKeys = {
  onCrop: 'cultivationLog.deletion.summaryOnCrop',
  onBed: 'cultivationLog.deletion.summaryOnBed',
  onHandedBed: 'cultivationLog.deletion.summaryOnHandedBed'
};

const DELETE_WARNING_KEYS: Partial<Record<Known<LogType>, I18nKey>> = {
  [LOG_TYPES.sowing]: 'cultivationLog.deletion.warningSowing',
  [LOG_TYPES.thinning]: 'cultivationLog.deletion.warningLineOnly',
  [LOG_TYPES.prickingOut]: 'cultivationLog.deletion.warningLineOnly'
};

function deleteWarningKey({
  type,
  areCropsRetired
}: Pick<LogEntryView, 'type' | 'areCropsRetired'>): I18nKey {
  if (type === LOG_TYPES.seedlingPlanting) {
    return areCropsRetired
      ? 'cultivationLog.deletion.warningLineOnly'
      : 'cultivationLog.deletion.warningSeedlingPlanting';
  }
  return DELETE_WARNING_KEYS[type] ?? 'cultivationLog.deletion.warning';
}

export function logDeleteWarning({
  type,
  cropsCount = 1,
  areCropsRetired
}: Pick<LogEntryView, 'type' | 'cropsCount' | 'areCropsRetired'>): string {
  const warning = t(deleteWarningKey({ type, areCropsRetired }));
  if (!isBedMoveLogType(type) || cropsCount <= 1) return warning;
  const forEveryCrop = t('cultivationLog.deletion.forEveryCrop', {
    count: String(cropsCount)
  });
  return `${forEveryCrop} ${warning}`;
}

export function logEntrySentence(
  view: LogEntryView,
  today: string,
  keys: LogSentenceKeys
): string {
  const subject = logSubjectName(view);
  const values = {
    type: logTypeText(view.type).toLocaleLowerCase('es'),
    date: formatCalendarDay(view.date, today),
    bed: bedNameText(view.bed)
  };
  if (view.handover?.isWholeBed) {
    return t(keys.onHandedBed, { ...values, item: view.handover.itemName });
  }
  return subject
    ? t(keys.onCrop, { ...values, subject })
    : t(keys.onBed, values);
}

export function addedEntriesText(count: number): string {
  if (count === 0) return '';
  if (count === 1) return t('cultivationLog.loadMore.addedOne');
  return t('cultivationLog.loadMore.added', { count: String(count) });
}
