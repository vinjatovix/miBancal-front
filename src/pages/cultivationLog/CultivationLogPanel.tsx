import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../i18n/core/t';
import Button from '../../shared/components/Button/Button';
import { useLocalToday } from '../../shared/hooks/useLocalToday';
import { useToastActions } from '../../shared/toast/useToast';
import type { CultivationLogEntry } from '../../types/CultivationLog/CultivationLogEntry';
import JournalPanel from '../journal/components/JournalPanel/JournalPanel';
import type { JournalRegionProps } from '../journal/utils/journalRegion';
import LogContent from './components/LogContent/LogContent';
import LogFilters from './components/LogFilters/LogFilters';
import LogDeleteDialog from './components/LogDeleteDialog/LogDeleteDialog';
import LogEntryCard from './components/LogEntryCard/LogEntryCard';
import LogFormDialog from './components/LogFormDialog/LogFormDialog';
import type { UseCultivationLogReturn } from './hooks/useCultivationLog';
import { useLogDeletion } from './hooks/useLogDeletion';
import type { LogPanelFilters } from './utils/cultivationLogFilters';
import type { LogEntryView } from './utils/logEntryView';
import { CULTIVATION_LOG_TITLE_ID } from './utils/logFocus';

export interface CultivationLogPanelProps {
  readonly log: UseCultivationLogReturn;
  readonly filters: LogPanelFilters;
  readonly bedId?: string;
  readonly offeredBedIds?: ReadonlySet<string>;
  readonly activeFilterCount: number;
  readonly isGardenFiltered?: boolean;
  readonly onFiltersChange: (filters: LogPanelFilters) => void;
  readonly onClearFilters: () => void;
  readonly onSeeAllGardens?: () => void;
  readonly onBeforeLogSave?: () => void;
  readonly onLogSaved?: (savedLogId: string) => void;
  readonly region: JournalRegionProps;
}

export default function CultivationLogPanel({
  log,
  filters,
  bedId,
  offeredBedIds,
  activeFilterCount,
  isGardenFiltered,
  onFiltersChange,
  onClearFilters,
  onSeeAllGardens,
  onBeforeLogSave,
  onLogSaved,
  region
}: CultivationLogPanelProps) {
  const today = useLocalToday();
  const [isRecording, setIsRecording] = useState(false);
  const { showSuccessToast } = useToastActions();
  const { garden } = log;
  const hasBeds = !garden.hasNoBeds;

  const openForm = useCallback(() => setIsRecording(true), []);
  const closeForm = useCallback(() => setIsRecording(false), []);
  const handleSaved = useCallback(
    (entry?: CultivationLogEntry) => {
      showSuccessToast(t('cultivationLog.toast.recorded'));
      setIsRecording(false);
      if (entry?.id) {
        onLogSaved?.(entry.id);
      }
    },
    [showSuccessToast, onLogSaved]
  );

  const isTitleFocusRequested = useRef(false);
  useEffect(() => {
    if (!isTitleFocusRequested.current) return;
    isTitleFocusRequested.current = false;
    document.getElementById(CULTIVATION_LOG_TITLE_ID)?.focus();
  });
  const focusTitle = useCallback(() => {
    isTitleFocusRequested.current = true;
  }, []);
  const deletion = useLogDeletion(focusTitle);
  const askToDelete = deletion.ask;

  const renderEntry = useCallback(
    (view: LogEntryView) => (
      <LogEntryCard view={view} today={today} onDelete={askToDelete} />
    ),
    [today, askToDelete]
  );

  return (
    <>
      <JournalPanel
        region={region}
        titleId={CULTIVATION_LOG_TITLE_ID}
        title={t('cultivationLog.page.title')}
        intro={t('cultivationLog.page.intro')}
        action={
          hasBeds && (
            <Button variant="primary" icon="edit_note" onClick={openForm}>
              {t('cultivationLog.page.record')}
            </Button>
          )
        }
      >
        <LogFilters
          filters={filters}
          bedId={bedId}
          offeredBedIds={offeredBedIds}
          garden={garden}
          today={today}
          activeFilterCount={activeFilterCount}
          onChange={onFiltersChange}
          onClear={onClearFilters}
        />
        <LogContent
          log={log}
          today={today}
          hasActiveFilters={activeFilterCount > 0}
          isBedSelected={bedId !== undefined}
          isGardenFiltered={isGardenFiltered}
          onClearFilters={onClearFilters}
          onSeeAllGardens={onSeeAllGardens}
          onRecord={hasBeds ? openForm : undefined}
          renderEntry={renderEntry}
        />
      </JournalPanel>
      {isRecording && (
        <LogFormDialog
          garden={garden}
          today={today}
          onClose={closeForm}
          onBeforeSave={onBeforeLogSave}
          onSaved={handleSaved}
        />
      )}
      {deletion.pending && (
        <LogDeleteDialog
          view={deletion.pending}
          today={today}
          check={deletion.check}
          isDeleting={deletion.isDeleting}
          onConfirm={(reopensReminders) =>
            void deletion.confirm(reopensReminders)
          }
          onCancel={deletion.cancel}
        />
      )}
    </>
  );
}
