import { useCallback, useMemo, type ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../shared/components/Loader/Loader';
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

import './logContent.css';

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

function NamesError({ log }: { readonly log: UseCultivationLogReturn }) {
  if (!log.hasNameErrors) return null;
  return (
    <section className="log-content__notice log-content__notice--error">
      <p className="log-content__notice-text">
        {t('cultivationLog.loadErrors.names')}
      </p>
      <Button variant="secondary" size="sm" onClick={log.retryNames}>
        {t('cultivationLog.loadErrors.retry')}
      </Button>
    </section>
  );
}

function SharedError({ log }: { readonly log: UseCultivationLogReturn }) {
  if (!log.garden.sharedError) return null;
  return (
    <section className="log-content__notice log-content__notice--error">
      <p className="log-content__notice-text">
        {t('journal.sharing.loadError')}
      </p>
      <Button variant="secondary" size="sm" onClick={log.garden.retryShared}>
        {t('cultivationLog.loadErrors.retry')}
      </Button>
    </section>
  );
}

function NoBedsNotice() {
  return (
    <section className="log-content__notice">
      <p className="log-content__notice-text">
        {t('cultivationLog.empty.noBeds')}
      </p>
      <Button to="/locations" variant="secondary" size="sm" icon="yard">
        {t('cultivationLog.empty.goToLocations')}
      </Button>
    </section>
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
    <div className="log-content">
      <NamesError log={log} />
      <SharedError log={log} />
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
