import type { JSX } from 'react';

import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/beds';
import '../../../../i18n/messages/locations';
import '../../../../i18n/messages/touchPlan';
import Icon from '../../../../shared/components/Icon/Icon';
import {
  HELP_SYMBOLS,
  touchHelpFor,
  type HelpTopic,
  type TouchHelpContext
} from './touchHelpTopics';

import './touchPlan.css';

function TopicIcon({ icon }: Pick<HelpTopic, 'icon'>): JSX.Element {
  switch (icon) {
    case HELP_SYMBOLS.add:
      return <Icon name="add" decorative />;
    case HELP_SYMBOLS.more:
      return <>⋯</>;
    default:
      return <LayoutGlyph name={icon} />;
  }
}

export interface TouchHelpSheetProps {
  readonly context: TouchHelpContext;
}

export default function TouchHelpSheet({
  context
}: TouchHelpSheetProps): JSX.Element {
  return (
    <>
      <h2 className="touch-plan-sheet__title">{t('touchPlan.help.title')}</h2>
      {touchHelpFor(context).map(({ titleKey, topics }) => (
        <section key={titleKey}>
          <h3 className="touch-help__group">{t(titleKey)}</h3>
          <ul className="touch-help__list">
            {topics.map(({ icon, nameKey, textKey }) => (
              <li key={nameKey} className="touch-help__topic">
                <span className="touch-help__icon" aria-hidden="true">
                  <TopicIcon icon={icon} />
                </span>
                <span>
                  <strong>{t(nameKey)}</strong>
                  <span className="touch-help__text">{t(textKey)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
