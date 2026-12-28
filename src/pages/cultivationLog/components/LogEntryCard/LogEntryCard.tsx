import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import {
  LOG_TYPES,
  type LogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import {
  cropText,
  DELETE_BUTTON_KEYS,
  logEntrySentence,
  logEntryName,
  logTypeText
} from '../../utils/cultivationLogTexts';
import type { LogDetailRow } from '../../utils/logDetailRows';
import {
  UNKNOWN_LOG_VALUE,
  type Known,
  type LogEntryView
} from '../../utils/logEntryView';
import { logEntryCardId } from '../../utils/logFocus';
import { NAME_STATUSES } from '../../utils/logGarden';
import { isDeletedBed } from '../../utils/logNames';
import { bedNameText, speciesText } from '../../utils/logNameTexts';

import './logEntryCard.css';

export interface LogEntryCardProps {
  readonly view: LogEntryView;
  readonly today: string;
  readonly onDelete?: (view: LogEntryView) => void;
}

const TYPE_ICONS: Record<Known<LogType>, IconName> = {
  [LOG_TYPES.watering]: 'water_drop',
  [LOG_TYPES.fertilization]: 'eco',
  [LOG_TYPES.pruning]: 'content_cut',
  [LOG_TYPES.harvest]: 'sheaf_of_rice',
  [LOG_TYPES.treatment]: 'local_pharmacy',
  [LOG_TYPES.transplant]: 'sync_alt',
  [LOG_TYPES.recovery]: 'check_circle',
  [UNKNOWN_LOG_VALUE]: 'info'
};

function subjectText(view: LogEntryView, today: string): string | undefined {
  if (view.scope === UNKNOWN_LOG_VALUE)
    return t('cultivationLog.entry.unavailable');
  if (view.crop) return cropText(view.crop, today);
  return view.species ? speciesText(view.species) : undefined;
}

function DetailValue({ row }: { readonly row: LogDetailRow }) {
  if (!row.href) return <>{row.value}</>;
  return (
    <Link to={row.href} className="log-entry__link">
      {row.value}
    </Link>
  );
}

function DeletedBedBadge() {
  return (
    <>
      {' '}
      <span className="log-entry__badge">
        {t('cultivationLog.entry.bedDeleted')}
      </span>
    </>
  );
}

export default function LogEntryCard({
  view,
  today,
  onDelete
}: LogEntryCardProps) {
  const subject = subjectText(view, today);
  const isRetired =
    view.crop?.status === NAME_STATUSES.found && view.crop.value.isRetired;
  return (
    <article
      id={logEntryCardId(view.id)}
      className="log-entry"
      aria-label={logEntryName(view)}
      tabIndex={-1}
    >
      <header className="log-entry__header">
        <h4 className="log-entry__title">
          <Icon name={TYPE_ICONS[view.type]} decorative />
          {logTypeText(view.type)}
        </h4>
        <div className="log-entry__badges">
          {view.sharingBadge && (
            <span className="log-entry__badge">{view.sharingBadge}</span>
          )}
          {isRetired && (
            <span className="log-entry__badge">
              {t('cultivationLog.entry.retired')}
            </span>
          )}
        </div>
      </header>
      <div className="log-entry__place">
        {subject && <p className="log-entry__subject">{subject}</p>}
        <p className="log-entry__bed">
          <Icon name="yard" decorative className="log-entry__icon" />
          <span className="log-entry__bed-name">
            {bedNameText(view.bed)}
            {isDeletedBed(view.bed) && <DeletedBedBadge />}
          </span>
        </p>
        {view.recordedBy && (
          <p className="log-entry__author">
            <Icon name="person" decorative className="log-entry__icon" />
            <span>
              {t('cultivationLog.entry.author', { name: view.recordedBy })}
            </span>
          </p>
        )}
      </div>
      {view.details.length > 0 && (
        <dl className="log-entry__details">
          {view.details.map((row) => (
            <div key={row.labelKey} className="log-entry__detail">
              <dt>{t(row.labelKey)}</dt>
              <dd>
                <DetailValue row={row} />
                {row.isBedDeleted && <DeletedBedBadge />}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {view.notes && <p className="log-entry__notes">{view.notes}</p>}
      {onDelete && view.canDelete !== false && (
        <div className="log-entry__actions">
          <Button
            variant="secondary"
            size="sm"
            icon="delete"
            aria-label={logEntrySentence(view, today, DELETE_BUTTON_KEYS)}
            onClick={() => onDelete(view)}
          >
            {t('cultivationLog.entry.delete')}
          </Button>
        </div>
      )}
    </article>
  );
}
