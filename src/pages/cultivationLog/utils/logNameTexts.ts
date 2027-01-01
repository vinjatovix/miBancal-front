import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { NAME_STATUSES, type NameState } from './logGarden';
import type { LogBedName } from './logNames';

const TEXT_SEPARATOR = ' · ';

export function joinedText(parts: readonly (string | undefined)[]): string {
  return parts.filter(Boolean).join(TEXT_SEPARATOR);
}

export function nameText<T>(
  state: NameState<T>,
  toText: (value: T) => string,
  unavailableKey: I18nKey
): string {
  if (state.status === NAME_STATUSES.found) return toText(state.value);
  if (state.status === NAME_STATUSES.loading) {
    return t('cultivationLog.entry.loading');
  }
  return t(unavailableKey);
}

function bedText({ name, currentName, locationName }: LogBedName): string {
  const bed =
    currentName === undefined
      ? name
      : t('cultivationLog.entry.bedRenamed', {
          recorded: name,
          current: currentName
        });
  if (locationName === undefined) return bed;
  return t('cultivationLog.entry.bedInLocation', {
    bed,
    location: locationName
  });
}

export function bedNameText(state: NameState<LogBedName>): string {
  return nameText(state, bedText, 'cultivationLog.entry.bedUnavailable');
}

export function speciesText(state: NameState<string>): string {
  return nameText(
    state,
    (name) => name,
    'cultivationLog.entry.plantUnavailable'
  );
}
