import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import Button from '../Button/Button';
import Notice, { type NoticeProps } from './Notice';

export interface LoadErrorNoticeProps extends Pick<
  NoticeProps,
  'text' | 'density' | 'isAlert'
> {
  readonly error: unknown;
  readonly onRetry?: () => void;
}

export default function LoadErrorNotice({
  error,
  onRetry,
  density = 'compact',
  ...notice
}: LoadErrorNoticeProps): JSX.Element | null {
  if (!error) return null;
  return (
    <Notice tone="warning" density={density} {...notice}>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('errors.actions.retry')}
        </Button>
      )}
    </Notice>
  );
}
