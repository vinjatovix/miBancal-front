import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Icon from '../../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../../shared/components/Icon/iconPaths';
import type { AttentionView } from './outlookValueViews';

const ATTENTION_ICONS: Record<AttentionView, IconName> = {
  now: 'crisis_alert',
  soon: 'schedule',
  watch: 'visibility',
  none: 'visibility_off',
  unknown: 'info'
};

export interface OutlookAttentionBadgeProps {
  readonly attention: AttentionView;
}

export default function OutlookAttentionBadge({
  attention
}: OutlookAttentionBadgeProps): JSX.Element {
  return (
    <span className={`outlook-attention outlook-attention--${attention}`}>
      <Icon name={ATTENTION_ICONS[attention]} decorative />
      <span className="sr-only">{t('anomalyOutlook.attention.prefix')} </span>
      <span>{t(`anomalyOutlook.attention.${attention}`)}</span>
    </span>
  );
}
