import { t } from '../../../../i18n/core/t';
import JournalLoadMore from '../../../journal/components/JournalLoadMore/JournalLoadMore';

export interface LogLoadMoreProps {
  readonly hasNextPage: boolean;
  readonly isLoading: boolean;
  readonly hasFailed: boolean;
  readonly announcement: string;
  readonly onLoadMore: () => void;
}

export default function LogLoadMore({ hasFailed, ...rest }: LogLoadMoreProps) {
  return (
    <JournalLoadMore
      {...rest}
      text={t('cultivationLog.loadMore.action')}
      errorText={
        hasFailed ? t('cultivationLog.loadErrors.nextPage') : undefined
      }
    />
  );
}
