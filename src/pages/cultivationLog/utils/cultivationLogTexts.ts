import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import {
  calendarDaysBetween,
  formatCalendarDay,
  formatCalendarDayLong
} from '../../../shared/utils/calendarDay';
import { formatSharedBedOption } from '../../../shared/utils/gardenSharing';
import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { LogType } from '../../../types/CultivationLog/cultivationLogValues';
import type { Known, LogEntryView } from './logEntryView';
import type { LogCrop, LogCropGroup, NameState } from './logGarden';
import { bedNameText, nameText, speciesText } from './logNameTexts';

const TEXT_SEPARATOR = ' · ';

function joined(parts: readonly (string | undefined)[]): string {
  return parts.filter(Boolean).join(TEXT_SEPARATOR);
}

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
  return joined([...plantNameText(crop), sownAtText(crop, today)]);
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
  return joined([...plantNameText(group), detail, bedName]);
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

const TYPE_KEYS: Record<Known<LogType>, I18nKey> = {
  watering: 'cultivationLog.type.watering',
  fertilization: 'cultivationLog.type.fertilization',
  pruning: 'cultivationLog.type.pruning',
  harvest: 'cultivationLog.type.harvest',
  treatment: 'cultivationLog.type.treatment',
  transplant: 'cultivationLog.type.transplant',
  recovery: 'cultivationLog.type.recovery',
  unknown: 'cultivationLog.type.unknown'
};

export function logTypeText(type: Known<LogType>): string {
  return t(TYPE_KEYS[type]);
}

export function logDayTitle(date: string, today: string): string {
  const daysAgo = calendarDaysBetween(date, today);
  if (daysAgo === 0) return t('cultivationLog.day.today');
  if (daysAgo === 1) return t('cultivationLog.day.yesterday');
  return formatCalendarDayLong(date, today);
}

export function cropSetSubjectText(
  species: NameState<string> | undefined,
  count?: number
): string {
  const speciesName = species
    ? speciesText(species)
    : t('cultivationLog.entry.plantUnavailable');
  const countText =
    count === 1
      ? t('cultivationLog.entry.plantCountOne')
      : t('cultivationLog.entry.plantCount', { count: String(count ?? 0) });
  return joined([speciesName, countText]);
}

export function logSubjectName(
  view: Pick<LogEntryView, 'scope' | 'crop' | 'species' | 'cropsCount'>
): string | undefined {
  if (view.scope === 'unknown') return t('cultivationLog.entry.unavailable');
  if (view.scope === 'crops') {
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

export function logEntryName(view: LogEntryView): string {
  return [logTypeText(view.type), logSubjectName(view), bedNameText(view.bed)]
    .filter(Boolean)
    .join(', ');
}

export interface LogSentenceKeys {
  readonly onCrop: I18nKey;
  readonly onBed: I18nKey;
}

export const DELETE_BUTTON_KEYS: LogSentenceKeys = {
  onCrop: 'cultivationLog.entry.deleteOnCrop',
  onBed: 'cultivationLog.entry.deleteOnBed'
};

export const DELETE_SUMMARY_KEYS: LogSentenceKeys = {
  onCrop: 'cultivationLog.deletion.summaryOnCrop',
  onBed: 'cultivationLog.deletion.summaryOnBed'
};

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
  return subject
    ? t(keys.onCrop, { ...values, subject })
    : t(keys.onBed, values);
}

export function addedEntriesText(count: number): string {
  if (count === 0) return '';
  if (count === 1) return t('cultivationLog.loadMore.addedOne');
  return t('cultivationLog.loadMore.added', { count: String(count) });
}
