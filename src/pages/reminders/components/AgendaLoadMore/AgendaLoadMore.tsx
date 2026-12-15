import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';

import './agendaLoadMore.css';

export interface AgendaLoadMoreProps {
  readonly hasNextPage: boolean;
  readonly isLoading: boolean;
  readonly announcement: string;
  readonly onLoadMore: () => void;
}

export default function AgendaLoadMore({
  hasNextPage,
  isLoading,
  announcement,
  onLoadMore
}: AgendaLoadMoreProps) {
  return (
    <div className="agenda-load-more">
      {hasNextPage && (
        <Button
          variant="secondary"
          disabled={isLoading}
          aria-busy={isLoading || undefined}
          onClick={onLoadMore}
        >
          {t('reminder.loadMore.action')}
        </Button>
      )}
      {isLoading && <Spinner />}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
