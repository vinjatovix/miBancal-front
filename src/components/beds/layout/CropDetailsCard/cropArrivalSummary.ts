import type { CropDetails } from './cropDetailsTypes';
import {
  sharedFlag,
  sharedText,
  type SharedFlag,
  type SharedText
} from './cropDetailsValues';

export interface CropArrivalSummary {
  readonly day: SharedText;
  readonly estimatedSowing: SharedFlag;
  readonly isEveryCropReceived: boolean;
}

export function cropArrivalSummary(
  crops: readonly { readonly details: Pick<CropDetails, 'arrival'> }[],
  selectedCount: number
): CropArrivalSummary | null {
  const arrivals = crops.map(({ details }) => details.arrival);
  if (arrivals.every((arrival) => arrival === null)) return null;
  return {
    day: sharedText(arrivals.map((arrival) => arrival?.arrivedAt ?? null)),
    estimatedSowing: sharedFlag(
      arrivals.map((arrival) => Boolean(arrival?.sownAtEstimated))
    ),
    isEveryCropReceived:
      arrivals.length === selectedCount && !arrivals.includes(null)
  };
}
