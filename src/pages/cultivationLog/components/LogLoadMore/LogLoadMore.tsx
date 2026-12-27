import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';

import './logLoadMore.css';

export interface LogLoadMoreProps {
  readonly hasNextPage: boolean;
  readonly isLoading: boolean;
  readonly hasFailed: boolean;
  readonly announcement: string;
  readonly onLoadMore: () => void;
}

export default function LogLoadMore({
  hasNextPage,
  isLoading,
  hasFailed,
  announcement,
  onLoadMore
}: LogLoadMoreProps) {
  const showsError = hasFailed && !isLoading;
  return (
    <div className="log-load-more">
      {showsError && (
        <div className="log-load-more__error">
          <p role="alert" className="log-load-more__error-text">
            {t('cultivationLog.loadErrors.nextPage')}
          </p>
          <Button variant="secondary" size="sm" onClick={onLoadMore}>
            {t('cultivationLog.loadErrors.retry')}
          </Button>
        </div>
      )}
      {hasNextPage && !showsError && (
        <Button
          variant="secondary"
          disabled={isLoading}
          aria-busy={isLoading || undefined}
          onClick={onLoadMore}
        >
          {t('cultivationLog.loadMore.action')}
        </Button>
      )}
      {isLoading && <Spinner />}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
