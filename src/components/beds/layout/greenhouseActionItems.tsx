import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import type { BedAction } from './bedActionItems';
import LayoutGlyph from './LayoutGlyph';
import { LAYOUT_SHORTCUT_IDS } from './shortcuts/shortcutVocabulary';

export interface GreenhouseActionHandlers {
  readonly placed: boolean;
  readonly writeDisabledReason?: string;
  readonly onEdit?: () => void;
  readonly onRotate?: () => void;
  readonly onUnplace?: () => void;
  readonly onPlace?: () => void;
  readonly onDelete?: () => void;
}

export function greenhouseWriteBlockedReason(
  dirty: boolean,
  saving: boolean
): string | undefined {
  if (saving) return t('bed.layout.greenhouse.disabled_saving');
  return dirty ? t('bed.layout.greenhouse.actions.disabled_dirty') : undefined;
}

export function greenhouseActions(
  handlers: GreenhouseActionHandlers
): readonly BedAction[] {
  const { placed, writeDisabledReason } = handlers;
  const actions: readonly BedAction[] = [
    {
      key: 'edit',
      label: t('bed.layout.greenhouse.actions.edit'),
      icon: <LayoutGlyph name="edit" />,
      onSelect: handlers.onEdit,
      shortcut: placed ? LAYOUT_SHORTCUT_IDS.editGreenhouse : undefined,
      disabledReason: writeDisabledReason
    },
    {
      key: 'rotate',
      label: t('bed.layout.greenhouse.actions.rotate'),
      icon: <LayoutGlyph name="rotate" />,
      onSelect: placed ? handlers.onRotate : undefined,
      shortcut: LAYOUT_SHORTCUT_IDS.rotateGreenhouse
    },
    placed
      ? {
          key: 'unplace',
          label: t('bed.layout.greenhouse.actions.unplace'),
          icon: <LayoutGlyph name="unplace" />,
          onSelect: handlers.onUnplace,
          shortcut: LAYOUT_SHORTCUT_IDS.unplaceGreenhouse
        }
      : {
          key: 'place',
          label: t('bed.layout.greenhouse.actions.place'),
          icon: <Icon name="push_pin" decorative />,
          onSelect: handlers.onPlace
        },
    {
      key: 'delete',
      label: t('bed.layout.greenhouse.actions.delete'),
      icon: <LayoutGlyph name="trash" />,
      onSelect: handlers.onDelete,
      shortcut: placed ? LAYOUT_SHORTCUT_IDS.deleteGreenhouse : undefined,
      disabledReason: writeDisabledReason,
      danger: true
    }
  ];
  return actions.filter((action) => action.onSelect !== undefined);
}
