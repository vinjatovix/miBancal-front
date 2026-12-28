import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import {
  formatCalendarDay,
  formatCalendarDayLong
} from '../../../shared/utils/calendarDay';
import type {
  ReminderResolutionCode,
  ReminderStatus,
  ReminderType
} from '../../../types/Reminder/Reminder';
import type { AgendaGroup } from './agendaGroups';
import {
  cropGroupKey,
  type BedOption,
  type CropGroup,
  type CropOption
} from '../../../shared/utils/gardenLookup';
import type { ReminderTargetChoice } from './reminderForm';
import type { ReminderAuthors } from './reminderAuthors';
import type {
  CauseView,
  DeferralView,
  Known,
  ReminderView
} from './reminderView';

const TYPE_KEYS: Record<Known<ReminderType>, I18nKey> = {
  watering: 'reminder.type.watering',
  fertilization: 'reminder.type.fertilization',
  pruning: 'reminder.type.pruning',
  treatment: 'reminder.type.treatment',
  rotation: 'reminder.type.rotation',
  harvest: 'reminder.type.harvest',
  transplant: 'reminder.type.transplant',
  unknown: 'reminder.type.unknown'
};

const STATUS_KEYS: Record<Known<ReminderStatus>, I18nKey> = {
  pending: 'reminder.status.pending',
  completed: 'reminder.status.completed',
  dismissed: 'reminder.status.dismissed',
  unknown: 'reminder.status.unknown'
};

const TARGET_KEYS: Record<ReminderTargetChoice, I18nKey> = {
  bed: 'reminder.target.bed',
  crop: 'reminder.target.crop',
  plant: 'reminder.target.plant'
};

const MAX_LISTED_PLANTS = 3;

export function reminderTypeKey(type: Known<ReminderType>): I18nKey {
  return TYPE_KEYS[type];
}

export function reminderStatusKey(status: Known<ReminderStatus>): I18nKey {
  return STATUS_KEYS[status];
}

export function reminderTargetKey(target: ReminderTargetChoice): I18nKey {
  return TARGET_KEYS[target];
}

export function formatResolvedAt(instant: string): string {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return instant;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function agendaGroupTitle(group: AgendaGroup, today: string): string {
  if (group.kind === 'overdue') return t('reminder.group.overdue');
  if (group.kind === 'today') return t('reminder.group.today');
  if (group.isTomorrow) return t('reminder.group.tomorrow');
  return formatCalendarDayLong(group.date, today);
}

export function bedOptionLabel(bed: BedOption): string {
  if (!bed.locationName) return bed.name;
  return t('reminder.filters.bedOption', {
    bed: bed.name,
    location: bed.locationName
  });
}

export function cropOptionLabel(crop: CropOption, today: string): string {
  return [
    crop.plantName ?? t('reminder.card.plantUnavailable'),
    crop.variety,
    t('reminder.card.sownAt', { date: formatCalendarDay(crop.sownAt, today) })
  ]
    .filter(Boolean)
    .join(' · ');
}

export function plantCountText(count: number): string {
  return count === 1
    ? t('reminder.card.plantCountOne')
    : t('reminder.card.plantCount', { count: String(count) });
}

export function cropGroupLabel(group: CropGroup): string {
  return [
    group.plantName ?? t('reminder.card.plantUnavailable'),
    group.variety,
    plantCountText(group.crops.length)
  ]
    .filter(Boolean)
    .join(' · ');
}

export function plantOptionLabel(
  crop: CropOption,
  position: number,
  today: string
): string {
  return t('reminder.form.plantOption', {
    number: String(position),
    date: formatCalendarDay(crop.sownAt, today)
  });
}

export function plantSetLabel(names: readonly string[], total: number): string {
  const unique = [...new Set(names)];
  const listed = unique.slice(0, MAX_LISTED_PLANTS).join(', ');
  const hidden = unique.length - MAX_LISTED_PLANTS;
  const namesText =
    hidden > 0
      ? t('reminder.card.namesAndMore', {
          names: listed,
          count: String(hidden)
        })
      : listed;
  return [namesText, plantCountText(total)].filter(Boolean).join(' · ');
}

export function reminderCropsText(
  view: Pick<ReminderView, 'plantInstanceIds'>,
  crops: readonly CropOption[],
  today: string
): string {
  if (view.plantInstanceIds.length === 1) {
    const [crop] = crops;
    return crop
      ? cropOptionLabel(crop, today)
      : t('reminder.card.cropUnavailable');
  }
  return plantSetLabel(
    crops.map((crop) => crop.plantName ?? t('reminder.card.plantUnavailable')),
    view.plantInstanceIds.length
  );
}

export function reminderTargetText(
  view: Pick<ReminderView, 'scope' | 'plantInstanceIds'>,
  crops: readonly CropOption[]
): string {
  if (view.scope === 'bed') return t('reminder.target.bed');
  if (view.scope !== 'crops') return t('reminder.target.unknown');
  if (view.plantInstanceIds.length === 1) return t('reminder.target.plant');
  const plants = new Set(crops.map(cropGroupKey));
  return plants.size === 1
    ? t('reminder.target.crop')
    : t('reminder.target.plants');
}

export function resolveReminderCrops(
  plantInstanceIds: readonly string[],
  cropsById: ReadonlyMap<string, CropOption>
): readonly CropOption[] {
  return plantInstanceIds.flatMap((id) => {
    const crop = cropsById.get(id);
    return crop ? [crop] : [];
  });
}

export function reminderErrorText(
  error: unknown,
  fallbackMessage = t('reminder.toast.actionError')
): string {
  if (
    error instanceof PreconditionFailedError ||
    (error instanceof ApiError && error.status === 412)
  ) {
    return t('reminder.errors.conflictVersion');
  }
  if (error instanceof ApiError) {
    if (error.status === 403) return t('reminder.errors.deleteForbidden');
    if (error.status === 404) return t('reminder.errors.notFound');
    if (error.status === 409) return t('reminder.errors.typeLocked');
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}

export function authorLine(authors: ReminderAuthors): string | undefined {
  const parts: string[] = [];
  if (authors.creator) {
    parts.push(t('reminder.card.author.created', { name: authors.creator }));
  }
  if (authors.closer && authors.closerVerb) {
    const key =
      authors.closerVerb === 'completed'
        ? 'reminder.card.author.completed'
        : 'reminder.card.author.dismissed';
    parts.push(t(key, { name: authors.closer }));
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export function pestLabel(anomalySlug?: string, anomalyName?: string): string {
  if (anomalyName) return anomalyName;
  if (anomalySlug) return anomalySlug;
  return t('reminder.system.defaultPest');
}

export function reminderCauseText(
  cause: CauseView | undefined,
  pest: string
): string | undefined {
  if (!cause) return undefined;
  if (cause.kind === 'anomalyRisk') {
    if (cause.outlookEntry === 'emergenceWindow') {
      return t('reminder.system.cause.emergenceWindow', { pest });
    }
    if (cause.outlookEntry === 'weatherRisk') {
      return t('reminder.system.cause.weatherRisk', { pest });
    }
    return t('reminder.system.cause.anomalyRiskUnknown', { pest });
  }
  if (cause.kind === 'followUp') {
    return t('reminder.system.cause.followUp');
  }
  return t('reminder.system.cause.unknown');
}

export function reminderDeferralText(
  deferral: DeferralView | undefined,
  today: string
): string | undefined {
  if (!deferral) return undefined;
  const date = formatCalendarDay(deferral.originalDate, today);
  if (deferral.reason === 'rain') {
    return t('reminder.system.deferral.rain', { date });
  }
  return t('reminder.system.deferral.unknown', { date });
}

const RESOLUTION_KEYS: Record<Known<ReminderResolutionCode>, I18nKey> = {
  actionLogged: 'reminder.system.resolution.actionLogged',
  anomalyRecovered: 'reminder.system.resolution.anomalyRecovered',
  instanceRemoved: 'reminder.system.resolution.instanceRemoved',
  bedRemoved: 'reminder.system.resolution.bedRemoved',
  bedEmptied: 'reminder.system.resolution.bedEmptied',
  riskSubsided: 'reminder.system.resolution.riskSubsided',
  unknown: 'reminder.system.resolution.unknown'
};

export function reminderResolutionText(
  resolutionCode?: Known<ReminderResolutionCode>
): string | undefined {
  if (!resolutionCode) return undefined;
  return t(RESOLUTION_KEYS[resolutionCode]);
}
