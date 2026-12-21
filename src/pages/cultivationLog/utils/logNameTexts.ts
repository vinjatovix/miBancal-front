import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { NameState } from './logGarden';

export function nameText<T>(
  state: NameState<T>,
  toText: (value: T) => string,
  unavailableKey: I18nKey
): string {
  if (state.status === 'found') return toText(state.value);
  if (state.status === 'loading') return t('cultivationLog.entry.loading');
  return t(unavailableKey);
}

export function bedNameText(state: NameState<BedOption>): string {
  return nameText(
    state,
    (bed) => bed.name,
    'cultivationLog.entry.bedUnavailable'
  );
}

export function speciesText(state: NameState<string>): string {
  return nameText(
    state,
    (name) => name,
    'cultivationLog.entry.plantUnavailable'
  );
}
