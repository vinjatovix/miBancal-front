import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import Badge from '../../../../shared/components/Badge/Badge';
import Button from '../../../../shared/components/Button/Button';
import JournalCard from '../../../journal/components/JournalCard/JournalCard';
import { CardNotes } from '../../../journal/components/JournalCard/JournalCardParts';
import { TASK_ICONS } from '../../../journal/utils/taskIcons';
import {
  cropText,
  DELETE_BUTTON_KEYS,
  handoverText,
  logEntrySentence,
  logEntryName,
  logTypeText
} from '../../utils/cultivationLogTexts';
import {
  LOG_SCOPES,
  LOG_TYPES
} from '../../../../types/CultivationLog/cultivationLogValues';
import { cropSetSubjectText } from '../../utils/logCropSet';
import type { LogDetailRow } from '../../utils/logDetailRows';
import { UNKNOWN_LOG_VALUE, type LogEntryView } from '../../utils/logEntryView';
import { logEntryCardId } from '../../utils/logFocus';
import { NAME_STATUSES } from '../../utils/logGarden';
import { isDeletedBed } from '../../utils/logNames';
import { bedNameText, speciesText } from '../../utils/logNameTexts';

import './logEntryDetails.css';

export interface LogEntryCardProps {
  readonly view: LogEntryView;
  readonly today: string;
  readonly onDelete?: (view: LogEntryView) => void;
}

function subjectText(view: LogEntryView, today: string): string | undefined {
  if (view.handover) return handoverText(view.handover);
  if (view.scope === UNKNOWN_LOG_VALUE)
    return t('cultivationLog.entry.unavailable');
  if (view.scope === LOG_SCOPES.crops) {
    return cropSetSubjectText(view.species, view.cropsCount);
  }
  if (view.crop) return cropText(view.crop, today);
  return view.species ? speciesText(view.species) : undefined;
}

function DeletedBedBadge() {
  return (
    <>
      {' '}
      <Badge size="sm">{t('cultivationLog.entry.bedDeleted')}</Badge>
    </>
  );
}

function DetailRows({ rows }: { readonly rows: readonly LogDetailRow[] }) {
  return (
    <dl className="log-entry-details">
      {rows.map(({ labelKey, value, href, isBedDeleted }) => (
        <div key={labelKey} className="log-entry-details__row">
          <dt>{t(labelKey)}</dt>
          <dd>
            {href ? <Link to={href}>{value}</Link> : value}
            {isBedDeleted && <DeletedBedBadge />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function LogEntryCard({
  view,
  today,
  onDelete
}: LogEntryCardProps) {
  const isRetired =
    view.crop?.status === NAME_STATUSES.found && view.crop.value.isRetired;
  const namesPlaces =
    view.handover?.isWholeBed ||
    (view.type === LOG_TYPES.transplant && view.details.length > 0);
  return (
    <JournalCard
      id={logEntryCardId(view.id)}
      label={logEntryName(view)}
      icon={TASK_ICONS[view.type]}
      title={logTypeText(view.type)}
      subject={subjectText(view, today)}
      aside={
        <>
          {isRetired && (
            <Badge size="sm">{t('cultivationLog.entry.retired')}</Badge>
          )}
          {onDelete && view.canDelete !== false && (
            <Button
              variant="secondary"
              size="sm"
              icon="delete"
              aria-label={logEntrySentence(view, today, DELETE_BUTTON_KEYS)}
              onClick={() => onDelete(view)}
            >
              {t('cultivationLog.entry.delete')}
            </Button>
          )}
        </>
      }
      place={
        !namesPlaces && (
          <p>
            {bedNameText(view.bed)}
            {isDeletedBed(view.bed) && <DeletedBedBadge />}
          </p>
        )
      }
      meta={
        <>
          {view.sharingBadge && <p>{view.sharingBadge}</p>}
          {view.recordedBy && (
            <p>{t('cultivationLog.entry.author', { name: view.recordedBy })}</p>
          )}
        </>
      }
    >
      {view.details.length > 0 && <DetailRows rows={view.details} />}
      <CardNotes text={view.notes} />
    </JournalCard>
  );
}
