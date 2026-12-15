import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { keyedByContent } from '../../../../../shared/utils/keyedByContent';
import type {
  InfectionEventsView,
  InfectionEventView
} from './infectionEventView';
import OutlookDisclosure from './OutlookDisclosure';
import {
  describeInfectionEvent,
  describeInfectionTiming
} from './weatherRiskTexts';

interface InfectionEventListProps {
  readonly events: InfectionEventsView;
  readonly asOf: string;
}

interface InfectionEventItemsProps {
  readonly events: readonly InfectionEventView[];
  readonly asOf: string;
}

function InfectionEventItems({
  events,
  asOf
}: InfectionEventItemsProps): JSX.Element {
  return (
    <ul className="infection-events__list">
      {keyedByContent(events, (event) => event.firstDay).map(
        ({ key, item: event }) => (
          <li key={key} className="infection-events__item">
            <p className="infection-events__timing">
              {describeInfectionTiming(event, asOf)}
            </p>
            <p className="infection-events__phrase">
              {describeInfectionEvent(event, asOf)}
            </p>
          </li>
        )
      )}
    </ul>
  );
}

function InfectionEventsBody({
  events,
  asOf
}: InfectionEventListProps): JSX.Element {
  if (events.noEventsReason !== undefined) {
    return (
      <p className="infection-events__empty">
        {t(
          `anomalyOutlook.weatherRisks.events.noEvents.${events.noEventsReason}`
        )}
      </p>
    );
  }
  return (
    <>
      <InfectionEventItems events={events.shown} asOf={asOf} />
      {events.folded.length > 0 && (
        <OutlookDisclosure
          label={t('anomalyOutlook.weatherRisks.events.foldedGroup', {
            count: events.folded.length
          })}
        >
          <InfectionEventItems events={events.folded} asOf={asOf} />
        </OutlookDisclosure>
      )}
    </>
  );
}

export default function InfectionEventList({
  events,
  asOf
}: InfectionEventListProps): JSX.Element {
  return (
    <div className="infection-events">
      <h5 className="infection-events__title">
        {t('anomalyOutlook.weatherRisks.events.title')}
      </h5>
      <InfectionEventsBody events={events} asOf={asOf} />
    </div>
  );
}
