import type { JSX } from 'react';

import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import {
  ORIGIN_NOTICE_KINDS,
  type CropOriginNotice,
  type OriginNoticeKind
} from './cropOriginNotices';

interface CropOriginNoticeListProps {
  readonly notices: readonly CropOriginNotice[];
}

const NOTICE_ICONS: Partial<Record<OriginNoticeKind, IconName>> = {
  [ORIGIN_NOTICE_KINDS.logsSowing]: 'menu_book',
  [ORIGIN_NOTICE_KINDS.leavesLog]: 'warning'
};

const NOTICE_CLASS = 'crop-origin-fields__notice';

export default function CropOriginNoticeList({
  notices
}: CropOriginNoticeListProps): JSX.Element {
  return (
    <>
      {notices.map(({ kind, text }) => {
        const icon = NOTICE_ICONS[kind];
        return (
          <span
            key={kind}
            className={
              kind === ORIGIN_NOTICE_KINDS.leavesLog
                ? `${NOTICE_CLASS} ${NOTICE_CLASS}--warning`
                : NOTICE_CLASS
            }
          >
            {icon && <Icon name={icon} decorative />}
            <span>{text}</span>
          </span>
        );
      })}
    </>
  );
}
