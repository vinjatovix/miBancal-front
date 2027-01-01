import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import {
  DELETED_ACCOUNT_HOLDER,
  personName
} from '../../../shared/utils/gardenSharing';
import type {
  CultivationLogEntry,
  HandoverEntry
} from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isHandoverDirection,
  LOG_TYPES,
  type HandoverDirection
} from '../../../types/CultivationLog/cultivationLogValues';
import { NAME_STATUSES } from './logGarden';
import { speciesState, type LogNames } from './logNames';
import { speciesText } from './logNameTexts';
import {
  isBedHandover,
  recordedSpeciesId,
  recordedText
} from './logRecordedNames';

export interface LogHandover {
  readonly isWholeBed: boolean;
  readonly itemName: string;
  readonly sentence?: string;
}

interface HandoverSentenceKeys {
  readonly byReader: I18nKey;
  readonly byOther: I18nKey;
}

const SENTENCE_KEYS: Readonly<Record<HandoverDirection, HandoverSentenceKeys>> =
  {
    departure: {
      byReader: 'cultivationLog.handover.departureByReader',
      byOther: 'cultivationLog.handover.departureByOther'
    },
    arrival: {
      byReader: 'cultivationLog.handover.arrivalByReader',
      byOther: 'cultivationLog.handover.arrivalByOther'
    }
  };

function itemNameOf(entry: HandoverEntry, names: LogNames): string {
  if (isBedHandover(entry)) {
    return (
      recordedText(entry.bedName) ?? t('cultivationLog.entry.bedUnavailable')
    );
  }
  const plantId = recordedSpeciesId(entry);
  return speciesText(
    plantId
      ? speciesState(plantId, names)
      : { status: NAME_STATUSES.unavailable }
  );
}

function authorName(recordedBy: string | undefined): string {
  if (recordedBy === DELETED_ACCOUNT_HOLDER) {
    return t('cultivationLog.handover.deletedAccount');
  }
  return personName(recordedBy) ?? t('cultivationLog.handover.someone');
}

function sentenceOf(
  { details, recordedBy }: HandoverEntry,
  item: string,
  currentUsername?: string
): string | undefined {
  if (!isHandoverDirection(details.direction)) return undefined;
  const keys = SENTENCE_KEYS[details.direction];
  return recordedBy && recordedBy === currentUsername
    ? t(keys.byReader, { item })
    : t(keys.byOther, { item, name: authorName(recordedBy) });
}

export function handoverOf(
  entry: CultivationLogEntry,
  names: LogNames,
  currentUsername?: string
): LogHandover | undefined {
  if (entry.type !== LOG_TYPES.handover) return undefined;
  const itemName = itemNameOf(entry, names);
  return {
    isWholeBed: isBedHandover(entry),
    itemName,
    sentence: sentenceOf(entry, itemName, currentUsername)
  };
}
