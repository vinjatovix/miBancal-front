import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import LayoutGlyph from './LayoutGlyph';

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
  readonly shortcut?: string;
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
      shortcut: t('bed.layout.key_r')
    },
    {
      key: 'unplace',
      label: t('bed.layout.unplace_bed'),
      icon: <LayoutGlyph name="unplace" />,
      onSelect: props.onUnplace,
      shortcut: t('bed.layout.key_u')
    },
    {
      key: 'edit',
      label: t('bed.layout.edit_bed_action'),
      icon: <LayoutGlyph name="edit" />,
      onSelect: props.onEdit
    },
    {
      key: 'duplicate',
      label: t('bed.duplicate.action'),
      icon: <Icon name="content_copy" decorative />,
      onSelect: props.onDuplicateBed,
      disabledReason: props.duplicateBedDisabledReason
    },
    {
      key: 'anomalies',
      label: t('bed.layout.view_bed_anomalies'),
      icon: <Icon name="crisis_alert" decorative />,
      onSelect: props.onViewAnomalies
    },
    {
      key: 'delete',
      label: t('bed.layout.delete_bed_action'),
      icon: <LayoutGlyph name="trash" />,
      onSelect: props.onDelete,
      danger: true
    }
  ];
  return actions.filter((action) => action.onSelect !== undefined);
}
