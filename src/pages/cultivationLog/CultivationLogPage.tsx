import { useCallback, useState } from 'react';

import { t } from '../../i18n/core/t';
import Button from '../../shared/components/Button/Button';
import { useLocalToday } from '../../shared/hooks/useLocalToday';
import { useToastActions } from '../../shared/toast/useToast';
import LogContent from './components/LogContent/LogContent';
import LogFilters from './components/LogFilters/LogFilters';
import LogDeleteDialog from './components/LogDeleteDialog/LogDeleteDialog';
import LogEntryCard from './components/LogEntryCard/LogEntryCard';
import LogFormDialog from './components/LogFormDialog/LogFormDialog';
import { useCultivationLog } from './hooks/useCultivationLog';
import { useCultivationLogFilters } from './hooks/useCultivationLogFilters';
import { useLogDeletion } from './hooks/useLogDeletion';
import type { LogEntryView } from './utils/logEntryView';

import './cultivationLogPage.css';

export const CULTIVATION_LOG_TITLE_ID = 'cultivation-log-title';

export default function CultivationLogPage() {
  const today = useLocalToday();
  const filterState = useCultivationLogFilters();
  const log = useCultivationLog(filterState.filters);
  const [isRecording, setIsRecording] = useState(false);
  const { showSuccessToast } = useToastActions();
  const { garden } = log;
  const hasBeds = !(garden.status === 'success' && garden.beds.length === 0);

  const openForm = useCallback(() => setIsRecording(true), []);
  const closeForm = useCallback(() => setIsRecording(false), []);
  const handleSaved = useCallback(() => {
    showSuccessToast(t('cultivationLog.toast.recorded'));
    setIsRecording(false);
  }, [showSuccessToast]);

  const focusTitle = useCallback(
    () => document.getElementById(CULTIVATION_LOG_TITLE_ID)?.focus(),
    []
  );
  const deletion = useLogDeletion(focusTitle);
  const askToDelete = deletion.ask;

  const renderEntry = useCallback(
    (view: LogEntryView) => (
      <LogEntryCard view={view} today={today} onDelete={askToDelete} />
    ),
    [today, askToDelete]
  );

  return (
    <main className="cultivation-log">
      <div className="cultivation-log__container">
        <header className="cultivation-log__header">
          <div className="cultivation-log__heading">
            <h1
              id={CULTIVATION_LOG_TITLE_ID}
              tabIndex={-1}
              className="cultivation-log__title"
            >
              {t('cultivationLog.page.title')}
            </h1>
            <p className="cultivation-log__intro">
              {t('cultivationLog.page.intro')}
            </p>
          </div>
          {hasBeds && (
            <Button variant="primary" icon="edit_note" onClick={openForm}>
              {t('cultivationLog.page.record')}
            </Button>
          )}
        </header>
        <LogFilters
          filters={filterState.filters}
          garden={garden}
          today={today}
          activeFilterCount={filterState.activeFilterCount}
          onChange={filterState.setFilters}
          onClear={filterState.clearFilters}
        />
        <LogContent
          log={log}
          today={today}
          hasActiveFilters={filterState.hasActiveFilters}
          onClearFilters={filterState.clearFilters}
          onRecord={hasBeds ? openForm : undefined}
          renderEntry={renderEntry}
        />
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
      </div>
    </main>
  );
}
