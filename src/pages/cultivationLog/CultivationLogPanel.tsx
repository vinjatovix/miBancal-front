import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../i18n/core/t';
import Button from '../../shared/components/Button/Button';
import { useLocalToday } from '../../shared/hooks/useLocalToday';
import { useToastActions } from '../../shared/toast/useToast';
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

import './cultivationLogPanel.css';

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
  region
}: CultivationLogPanelProps) {
  const today = useLocalToday();
  const [isRecording, setIsRecording] = useState(false);
  const { showSuccessToast } = useToastActions();
  const { garden } = log;
  const hasBeds = !garden.hasNoBeds;

  const openForm = useCallback(() => setIsRecording(true), []);
  const closeForm = useCallback(() => setIsRecording(false), []);
  const handleSaved = useCallback(() => {
    showSuccessToast(t('cultivationLog.toast.recorded'));
    setIsRecording(false);
  }, [showSuccessToast]);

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
      <section className="cultivation-log" {...region}>
        <div className="cultivation-log__container">
          <div className="cultivation-log__header">
            <div className="cultivation-log__heading">
              <h2
                id={CULTIVATION_LOG_TITLE_ID}
                tabIndex={-1}
                className="cultivation-log__title"
              >
                {t('cultivationLog.page.title')}
              </h2>
              <p className="cultivation-log__intro">
                {t('cultivationLog.page.intro')}
              </p>
            </div>
            {hasBeds && (
              <Button variant="primary" icon="edit_note" onClick={openForm}>
                {t('cultivationLog.page.record')}
              </Button>
            )}
          </div>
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
        </div>
      </section>
      {isRecording && (
        <LogFormDialog
          garden={garden}
          today={today}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}
      {deletion.pending && (
        <LogDeleteDialog
          view={deletion.pending}
          today={today}
          isDeleting={deletion.isDeleting}
          onConfirm={() => void deletion.confirm()}
          onCancel={deletion.cancel}
        />
      )}
    </>
  );
}
