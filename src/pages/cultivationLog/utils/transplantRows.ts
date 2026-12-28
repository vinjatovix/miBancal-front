import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { TransplantDetails } from '../../../types/CultivationLog/CultivationLogEntry';
import type { LocationPermission } from '../../../types/Location/Location';
import type { NameState } from './logGarden';
import {
  bedState,
  isDeletedBed,
  type LogBedName,
  type LogNames
} from './logNames';
import { bedNameText } from './logNameTexts';

export interface LogDetailRow {
  readonly labelKey: I18nKey;
  readonly value: string;
  readonly href?: string;
  readonly isBedDeleted?: boolean;
}

export interface TransplantEntrySources {
  readonly details: TransplantDetails;
  readonly bedName?: string;
  readonly locationName?: string;
  readonly originBedName?: string;
  readonly permission?: LocationPermission;
}

const FROM_BED = 'cultivationLog.entry.labels.fromBed';
const TO_BED = 'cultivationLog.entry.labels.toBed';

function bedRow(state: NameState<LogBedName>, labelKey: I18nKey): LogDetailRow {
  return {
    labelKey,
    value: bedNameText(state),
    isBedDeleted: isDeletedBed(state)
  };
}

function hiddenBedRow(labelKey: I18nKey): LogDetailRow {
  return { labelKey, value: t('cultivationLog.entry.unsharedGarden') };
}

export function transplantRows(
  entry: TransplantEntrySources,
  names: LogNames
): readonly LogDetailRow[] {
  const { details, bedName, locationName, originBedName, permission } = entry;
  const { fromBedId, toBedId } = details;
  const seenBed = { bedName, locationName, permission };
  const origin =
    toBedId === undefined
      ? { ...seenBed, bedName: bedName ?? originBedName }
      : { bedName: originBedName, permission };

  return [
    fromBedId === undefined
      ? hiddenBedRow(FROM_BED)
      : bedRow(bedState(fromBedId, origin, names), FROM_BED),
    toBedId === undefined
      ? hiddenBedRow(TO_BED)
      : bedRow(bedState(toBedId, seenBed, names), TO_BED)
  ];
}
