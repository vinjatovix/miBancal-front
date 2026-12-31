import type { I18nKey } from '../../../i18n/core/types';

export interface LogDetailRow {
  readonly labelKey: I18nKey;
  readonly value: string;
  readonly href?: string;
  readonly isBedDeleted?: boolean;
}
