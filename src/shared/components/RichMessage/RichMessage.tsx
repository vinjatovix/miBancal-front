import { Fragment, type ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { splitTemplate } from '../../../i18n/core/splitTemplate';
import { reportMissingTranslation } from '../../observability/reportMissingTranslation';
import { keyedByContent } from '../../utils/keyedByContent';

interface RichMessageProps {
  readonly messageKey: I18nKey;
  readonly slots: Readonly<Record<string, ReactNode>>;
}

export function RichMessage({
  messageKey,
  slots
}: RichMessageProps): ReactNode {
  const rawText = t(messageKey);
  const segments = keyedByContent(splitTemplate(rawText));

  return (
    <>
      {segments.map(({ key, item: segment }) => {
        if (segment.type === 'text') {
          return <Fragment key={key}>{segment.value}</Fragment>;
        }

        const slotNode = slots[segment.name];
        if (slotNode === undefined) {
          reportMissingTranslation(`${messageKey}#${segment.name}`);
          return <Fragment key={key}>{`{${segment.name}}`}</Fragment>;
        }

        return <Fragment key={key}>{slotNode}</Fragment>;
      })}
    </>
  );
}
