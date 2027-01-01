import type { JSX } from 'react';

import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import { TOUCH_SHEETS } from '../hooks/touch/touchSheets';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';

import './touchPlan.css';

export interface TouchHelpButtonProps {
  readonly touch: Pick<TouchPlan, 'openerOf' | 'openSheet'>;
}

export default function TouchHelpButton({
  touch: { openerOf, openSheet }
}: TouchHelpButtonProps): JSX.Element {
  return (
    <button
      ref={openerOf(TOUCH_SHEETS.help)}
      type="button"
      className="touch-plan-bar__button"
      aria-label={t('touchPlan.help.trigger')}
      aria-haspopup="dialog"
      onClick={() => openSheet(TOUCH_SHEETS.help)}
    >
      <LayoutGlyph name="info" />
    </button>
  );
}
