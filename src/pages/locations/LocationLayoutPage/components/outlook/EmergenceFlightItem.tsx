import { useId, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { keyedByContent } from '../../../../../shared/utils/keyedByContent';
import type {
  EmergenceFlightView,
  EmergenceThresholdView
} from './emergenceFlightView';
import EmergenceThresholdLine from './EmergenceThresholdLine';
import { describeFlightClosure, describeGeneration } from './outlookTexts';

export interface EmergenceFlightItemProps {
  readonly flight: EmergenceFlightView;
  readonly asOf: string;
  readonly windowApproximate: boolean;
}

interface FlightBodyProps extends EmergenceFlightItemProps {
  readonly titleId: string;
}

function shownThresholds(
  flight: EmergenceFlightView
): readonly EmergenceThresholdView[] {
  const laterExpected = flight.state === 'expected' && !flight.highlighted;
  return laterExpected ? flight.thresholds.slice(0, 1) : flight.thresholds;
}

function FlightBody({
  flight,
  asOf,
  windowApproximate,
  titleId
}: FlightBodyProps): JSX.Element | null {
  if (flight.state === 'over') {
    const closure = describeFlightClosure(flight, asOf);
    return closure ? (
      <p className="outlook-flight__summary">{closure}</p>
    ) : null;
  }
  return (
    <ul className="outlook-flight__thresholds" aria-labelledby={titleId}>
      {keyedByContent(shownThresholds(flight)).map(({ key, item }) => (
        <EmergenceThresholdLine
          key={key}
          threshold={item}
          asOf={asOf}
          windowApproximate={windowApproximate}
        />
      ))}
    </ul>
  );
}

export default function EmergenceFlightItem({
  flight,
  asOf,
  windowApproximate
}: EmergenceFlightItemProps): JSX.Element {
  const titleId = useId();
  const className = flight.highlighted
    ? 'outlook-flight outlook-flight--highlighted'
    : 'outlook-flight';

  return (
    <li
      className={className}
      aria-current={flight.highlighted ? 'true' : undefined}
    >
      <div className="outlook-flight__header">
        <span id={titleId} className="outlook-flight__title">
          {describeGeneration(flight.generation)}
        </span>
        <span
          className={`outlook-flight-state outlook-flight-state--${flight.state}`}
        >
          {t(`anomalyOutlook.flights.states.${flight.state}`)}
        </span>
      </div>
      <FlightBody
        flight={flight}
        asOf={asOf}
        windowApproximate={windowApproximate}
        titleId={titleId}
      />
    </li>
  );
}
