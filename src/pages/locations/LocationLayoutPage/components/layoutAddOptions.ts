import {
  GROWING_SPACE_KINDS,
  type GrowingSpaceKind
} from '../../../../components/beds/BedForm/growingSpaceProfiles';
import type { I18nKey } from '../../../../i18n/core/types';

export type AddOption = GrowingSpaceKind | 'greenhouse';

export interface AddMenuGroup {
  readonly id: 'growing-spaces' | 'structures';
  readonly labelKey: I18nKey;
  readonly options: readonly AddOption[];
}

export const ADD_MENU_GROUPS: readonly AddMenuGroup[] = [
  {
    id: 'growing-spaces',
    labelKey: 'bed.layout.add_menu.group_growing_spaces',
    options: GROWING_SPACE_KINDS
  },
  {
    id: 'structures',
    labelKey: 'bed.layout.add_menu.group_structures',
    options: ['greenhouse']
  }
] as const;

export const ADD_OPTION_LABEL_KEYS: Readonly<Record<AddOption, I18nKey>> = {
  bed: 'bed.layout.add_menu.option.bed',
  container: 'bed.layout.add_menu.option.container',
  seedbed: 'bed.layout.add_menu.option.seedbed',
  greenhouse: 'bed.layout.add_menu.option.greenhouse'
};
