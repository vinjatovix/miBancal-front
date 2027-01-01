import type { JSX } from 'react';

import '../../../i18n/messages/layoutSaving';
import { t } from '../../../i18n/core/t';
import Button from '../../../shared/components/Button/Button';
import Notice from '../../../shared/components/Notice/Notice';

import './layoutPlanNotice.css';

export interface LayoutPlanNoticeContent {
  readonly text: string;
  readonly onRetry?: () => void;
}

export interface LayoutPlanNoticeProps {
  readonly content: LayoutPlanNoticeContent | null;
}

export default function LayoutPlanNotice({
  content
}: LayoutPlanNoticeProps): JSX.Element {
  return (
    <div className="layout-plan-notice" aria-live="polite">
      {content && (
        <Notice
          text={content.text}
          tone={content.onRetry ? 'warning' : 'neutral'}
          density="compact"
        >
          {content.onRetry && (
            <Button size="sm" onClick={content.onRetry}>
              {t('layoutSaving.retry')}
            </Button>
          )}
        </Notice>
      )}
    </div>
  );
}
