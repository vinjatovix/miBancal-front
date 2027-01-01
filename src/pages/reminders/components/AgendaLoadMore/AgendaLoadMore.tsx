import { t } from '../../../../i18n/core/t';
import JournalLoadMore, {
  type JournalLoadMoreProps
} from '../../../journal/components/JournalLoadMore/JournalLoadMore';

export type AgendaLoadMoreProps = Omit<
  JournalLoadMoreProps,
  'text' | 'errorText'
>;

export default function AgendaLoadMore(props: AgendaLoadMoreProps) {
  return <JournalLoadMore {...props} text={t('reminder.loadMore.action')} />;
}
