import {
  DESTINATION_KINDS,
  DESTINATION_PLACEMENTS,
  destinationsOf,
  type TransplantDestination,
  type TransplantDestinationGroup
} from '../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';

export function buildTransplantDestination(
  overrides: Partial<TransplantDestination> = {}
): TransplantDestination {
  return {
    id: 'bed-2',
    name: 'Bancal grande',
    bedType: 'raised_bed',
    locationId: 'loc-1',
    locationName: 'Huerto',
    placement: DESTINATION_PLACEMENTS.here,
    ...overrides
  };
}

export function buildTransplantDestinationGroup(
  overrides: Partial<TransplantDestinationGroup> = {}
): TransplantDestinationGroup {
  return {
    locationId: 'loc-1',
    locationName: 'Huerto',
    isCurrent: true,
    kinds: [
      { kind: DESTINATION_KINDS.beds, beds: [buildTransplantDestination()] }
    ],
    ...overrides
  };
}

export function destinationNames(
  groups: readonly TransplantDestinationGroup[]
): readonly string[] {
  return destinationsOf(groups).map((destination) => destination.name);
}
