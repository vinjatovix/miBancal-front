import { useCallback, useMemo, type ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../shared/components/Loader/Loader';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import Notice from '../../../../shared/components/Notice/Notice';
import { useLoadMoreFocus } from '../../../../shared/hooks/useLoadMoreFocus';
import type { UseCultivationLogReturn } from '../../hooks/useCultivationLog';
import { addedEntriesText } from '../../utils/cultivationLogTexts';
import { entriesOfPages } from '../../utils/logDayGroups';
import type { LogEntryView } from '../../utils/logEntryView';
import { focusLogEntry } from '../../utils/logFocus';
import LogDayGroup from '../LogDayGroup/LogDayGroup';
import LogEmptyState, {
  type LogEmptyVariant
} from '../LogEmptyState/LogEmptyState';
import LogLoadMore from '../LogLoadMore/LogLoadMore';

export interface LogContentProps {
  readonly log: UseCultivationLogReturn;
  readonly today: string;
  readonly hasActiveFilters: boolean;
  readonly isBedSelected: boolean;
  readonly isGardenFiltered?: boolean;
  readonly onRecord?: () => void;
  readonly onClearFilters?: () => void;
  readonly onSeeAllGardens?: () => void;
  readonly renderEntry: (view: LogEntryView) => ReactNode;
}

function NoBedsNotice() {
  return (
    <Notice text={t('cultivationLog.empty.noBeds')}>
      <Button to="/locations" variant="secondary" size="sm" icon="yard">
        {t('cultivationLog.empty.goToLocations')}
      </Button>
    </Notice>
  );
}

export default function LogContent({
  log,
  today,
  hasActiveFilters,
  isBedSelected,
  isGardenFiltered,
  onRecord,
  onClearFilters,
  onSeeAllGardens,
  renderEntry
}: LogContentProps) {
  const { query, garden, views, groups } = log;
  const { fetchNextPage } = query;
  const visibleIds = useMemo(() => views.map((view) => view.id), [views]);
  const loadNextIds = useCallback(async () => {
    const result = await fetchNextPage();
    return entriesOfPages(result.data?.pages ?? []).map((entry) => entry.id);
  }, [fetchNextPage]);
  const { announcement, loadMore } = useLoadMoreFocus({
    visibleIds,
    loadNextIds,
    focusItem: focusLogEntry,
    announceAdded: addedEntriesText
  });

  if (query.isPending) return <Loader />;
  if (query.isError && !query.data) {
    return (
      <ErrorResponse
        error={query.error}
        onRetry={() => void query.refetch()}
        onClearFilters={hasActiveFilters ? onClearFilters : undefined}
      />
    );
  }

  const hasNoBeds = garden.hasNoBeds;
  const hasEntries = views.length > 0;

  return (
    <div className="journal-panel__content">
      <LoadErrorNotice
        density="default"
        error={log.hasNameErrors}
        text={t('cultivationLog.loadErrors.names')}
        onRetry={log.retryNames}
      />
      <LoadErrorNotice
        density="default"
        error={garden.sharedError}
        text={t('journal.sharing.loadError')}
        onRetry={garden.retryShared}
      />
      {hasNoBeds && hasEntries && <NoBedsNotice />}
      {!hasEntries && (
        <LogEmptyState
          variant={emptyVariant(
            hasNoBeds,
            hasActiveFilters,
            isBedSelected,
            Boolean(isGardenFiltered)
          )}
          onRecord={onRecord}
          onClearFilters={onClearFilters}
          onSeeAllGardens={onSeeAllGardens}
        />
      )}
      {groups.map((group) => (
        <LogDayGroup
          key={group.date}
          group={group}
          today={today}
          renderEntry={renderEntry}
        />
      ))}
      <LogLoadMore
        hasNextPage={query.hasNextPage}
        isLoading={query.isFetchingNextPage}
        hasFailed={query.isFetchNextPageError}
        announcement={announcement}
        onLoadMore={() => void loadMore()}
      />
    </div>
  );
}

function emptyVariant(
  hasNoBeds: boolean,
  hasActiveFilters: boolean,
  isBedSelected: boolean,
  isGardenFiltered: boolean
): LogEmptyVariant {
  if (hasActiveFilters) return 'filtered';
  if (hasNoBeds) return 'noBeds';
  if (isBedSelected) return 'bed';
  if (isGardenFiltered) return 'gardenFilter';
  return 'general';
}
