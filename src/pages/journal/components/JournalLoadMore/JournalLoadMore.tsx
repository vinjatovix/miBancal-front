import Button from '../../../../shared/components/Button/Button';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';

import './journalLoadMore.css';

export interface JournalLoadMoreProps {
  readonly text: string;
  readonly hasNextPage: boolean;
  readonly isLoading: boolean;
  readonly errorText?: string;
  readonly announcement: string;
  readonly onLoadMore: () => void;
}

export default function JournalLoadMore({
  text,
  hasNextPage,
  isLoading,
  errorText,
  announcement,
  onLoadMore
}: JournalLoadMoreProps) {
  const visibleError = isLoading ? undefined : errorText;
  return (
    <div className="journal-load-more">
      <LoadErrorNotice
        error={visibleError}
        text={visibleError ?? ''}
        density="default"
        isAlert
        onRetry={onLoadMore}
      />
      {hasNextPage && !visibleError && (
        <Button
          variant="secondary"
          disabled={isLoading}
          aria-busy={isLoading || undefined}
          onClick={onLoadMore}
        >
          {text}
        </Button>
      )}
      {isLoading && <Spinner />}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
