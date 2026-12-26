import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import LayoutGlyph from './LayoutGlyph';
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from './shortcuts/shortcutVocabulary';

export interface BedActionHandlers {
  readonly onRotate?: () => void;
  readonly onUnplace?: () => void;
  readonly onEdit?: () => void;
  readonly onDuplicateBed?: () => void;
  readonly duplicateBedDisabledReason?: string;
  readonly onViewAnomalies?: () => void;
  readonly onDelete?: () => void;
}

export interface BedAction {
  readonly key: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly onSelect?: () => void;
  readonly shortcut?: LayoutShortcutId;
  readonly disabledReason?: string;
  readonly danger?: boolean;
}

export function bedActions(props: BedActionHandlers): readonly BedAction[] {
  const actions: readonly BedAction[] = [
    {
      key: 'rotate',
      label: t('bed.layout.rotate_action'),
      icon: <LayoutGlyph name="rotate" />,
      onSelect: props.onRotate,
      shortcut: LAYOUT_SHORTCUT_IDS.rotateBed
    },
    {
      key: 'unplace',
      label: t('bed.layout.unplace_bed'),
      icon: <LayoutGlyph name="unplace" />,
      onSelect: props.onUnplace,
      shortcut: LAYOUT_SHORTCUT_IDS.unplaceBed
    },
    {
      key: 'edit',
      label: t('bed.layout.edit_bed_action'),
      icon: <LayoutGlyph name="edit" />,
      onSelect: props.onEdit,
      shortcut: LAYOUT_SHORTCUT_IDS.editBed
    },
    {
      key: 'duplicate',
      label: t('bed.duplicate.action'),
      icon: <Icon name="content_copy" decorative />,
      onSelect: props.onDuplicateBed,
      shortcut: LAYOUT_SHORTCUT_IDS.duplicateBed,
      disabledReason: props.duplicateBedDisabledReason
    },
    {
      key: 'anomalies',
      label: t('bed.layout.view_bed_anomalies'),
      icon: <Icon name="crisis_alert" decorative />,
      onSelect: props.onViewAnomalies,
      shortcut: LAYOUT_SHORTCUT_IDS.bedAnomalies
    },
    {
      key: 'delete',
      label: t('bed.layout.delete_bed_action'),
      icon: <LayoutGlyph name="trash" />,
      onSelect: props.onDelete,
      shortcut: LAYOUT_SHORTCUT_IDS.deleteBed,
      danger: true
    }
  ];
  return actions.filter((action) => action.onSelect !== undefined);
}
