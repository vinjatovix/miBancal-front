import type { I18nKey } from '../../../../i18n/core/types';

export interface AddMenuBlockInput {
  readonly hasPositionChanges: boolean;
  readonly isSavingPosition: boolean;
}

export function addMenuBlockedKey(input: AddMenuBlockInput): I18nKey | null {
  if (input.isSavingPosition) {
    return 'bed.layout.add_menu.disabled_saving';
  }

  if (input.hasPositionChanges) {
    return 'bed.layout.add_menu.disabled_dirty';
  }

  return null;
}
