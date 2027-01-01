import { useCallback, useMemo, type ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import Notice from '../../../../shared/components/Notice/Notice';
import { useLoadMoreFocus } from '../../../../shared/hooks/useLoadMoreFocus';
import type { GardenLookup } from '../../hooks/useReminderGardenLookup';
import type { UseReminderAgendaReturn } from '../../hooks/useReminderAgenda';
import { dedupeById, type AgendaItem } from '../../utils/agendaGroups';
import { focusReminderCard } from '../../utils/reminderFocus';
import AgendaDayGroup from '../AgendaDayGroup/AgendaDayGroup';
import AgendaEmptyState, {
  type AgendaEmptyVariant
} from '../AgendaEmptyState/AgendaEmptyState';
import AgendaLoader from '../AgendaLoader/AgendaLoader';
import AgendaLoadMore from '../AgendaLoadMore/AgendaLoadMore';

export interface AgendaContentProps {
  readonly agenda: UseReminderAgendaReturn;
  readonly lookup: GardenLookup;
  readonly today: string;
  readonly hasActiveFilters: boolean;
  readonly isBedSelected: boolean;
  readonly isGardenFiltered?: boolean;
  readonly onCreate?: () => void;
  readonly onClearFilters: () => void;
  readonly onSeeAllGardens?: () => void;
  readonly renderCard: (item: AgendaItem) => ReactNode;
}

function emptyVariant(
  lookup: GardenLookup,
  hasActiveFilters: boolean,
  isBedSelected: boolean,
  isGardenFiltered: boolean
): AgendaEmptyVariant {
  if (lookup.hasNoBeds) return 'noBeds';
  if (hasActiveFilters) return 'filtered';
  if (isBedSelected) return 'bed';
  if (isGardenFiltered) return 'gardenFilter';
  return 'general';
}

function addedRemindersText(count: number): string {
  return t('reminder.loadMore.added', { count });
}

function LookupError({ lookup }: { readonly lookup: GardenLookup }) {
  if (lookup.status !== 'error') return null;
  return (
    <Notice tone="warning" text={t('reminder.lookup.error')}>
      <ErrorResponse error={lookup.error} onRetry={lookup.retry} />
    </Notice>
  );
}

export default function AgendaContent({
  agenda,
  lookup,
  today,
  hasActiveFilters,
  isBedSelected,
  isGardenFiltered,
  onCreate,
  onClearFilters,
  onSeeAllGardens,
  renderCard
}: AgendaContentProps) {
  const { query, views, groups } = agenda;
  const { fetchNextPage } = query;
  const visibleIds = useMemo(() => views.map((view) => view.id), [views]);
  const loadNextIds = useCallback(async () => {
    const result = await fetchNextPage();
    return dedupeById(result.data?.pages ?? []).map((reminder) => reminder.id);
  }, [fetchNextPage]);
  const { announcement, loadMore } = useLoadMoreFocus({
    visibleIds,
    loadNextIds,
    focusItem: focusReminderCard,
    announceAdded: addedRemindersText
  });

  if (query.isPending || lookup.status === 'loading') return <AgendaLoader />;
  if (query.isError && !query.data) {
    return (
      <ErrorResponse error={query.error} onRetry={() => void query.refetch()} />
    );
  }

  return (
    <div className="journal-panel__content">
      <LookupError lookup={lookup} />
      <LoadErrorNotice
        density="default"
        error={lookup.sharedError}
        text={t('journal.sharing.loadError')}
        onRetry={lookup.retryShared}
      />
      {views.length === 0 ? (
        <AgendaEmptyState
          variant={emptyVariant(
            lookup,
            hasActiveFilters,
            isBedSelected,
            Boolean(isGardenFiltered)
          )}
          onCreate={onCreate}
          onClearFilters={onClearFilters}
          onSeeAllGardens={onSeeAllGardens}
        />
      ) : (
        groups.map((group) => (
          <AgendaDayGroup
            key={group.key}
            group={group}
            today={today}
            renderItem={renderCard}
          />
        ))
      )}
      <AgendaLoadMore
        hasNextPage={query.hasNextPage}
        isLoading={query.isFetchingNextPage}
        announcement={announcement}
        onLoadMore={() => void loadMore()}
      />
    </div>
  );
}
