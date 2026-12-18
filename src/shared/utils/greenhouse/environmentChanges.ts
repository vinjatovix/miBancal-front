import type { LocationLayoutResponse } from '../../../types/Location/LocationLayout';

export interface EnvironmentChange {
  readonly id: string;
  readonly name: string;
}

function allBeds(layout: LocationLayoutResponse) {
  return [...layout.placedBeds, ...layout.unplacedBeds];
}

export function environmentChanges(
  before: LocationLayoutResponse,
  after: LocationLayoutResponse
): readonly EnvironmentChange[] {
  const previous = new Map(
    allBeds(before).map((bed) => [bed.id, bed.environment])
  );
  return allBeds(after)
    .filter(
      (bed) =>
        bed.environment === 'greenhouse' &&
        previous.has(bed.id) &&
        previous.get(bed.id) !== 'greenhouse'
    )
    .map(({ id, name }) => ({ id, name }));
}
