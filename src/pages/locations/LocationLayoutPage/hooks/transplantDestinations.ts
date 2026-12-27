import { normalizeSearchText } from '../../../../shared/utils/normalizeSearchText';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { SharedLocation } from './sharedLocation';
import type { Bed, BedType } from '../../../../types/Bed/Bed';

export const DESTINATION_PLACEMENTS = {
  here: 'here',
  elsewhere: 'elsewhere'
} as const;

export type TransplantDestinationPlacement =
  (typeof DESTINATION_PLACEMENTS)[keyof typeof DESTINATION_PLACEMENTS];

export interface TransplantDestination {
  readonly id: string;
  readonly name: string;
  readonly bedType: BedType | null;
  readonly locationId: string;
  readonly locationName: string;
  readonly placement: TransplantDestinationPlacement;
}

export interface TransplantDestinationGroup {
  readonly locationId: string;
  readonly locationName: string;
  readonly isCurrent: boolean;
  readonly beds: readonly TransplantDestination[];
}

export type DestinationBed = Pick<
  Bed,
  'id' | 'name' | 'bedType' | 'locationId' | 'position'
> & {
  readonly deleted?: boolean;
  readonly location?: { readonly name: string } | null;
};

interface DestinationFilter {
  readonly selectionBedIds: ReadonlySet<string>;
  readonly removedIds: ReadonlySet<string>;
  readonly query: string;
}

function isOffered(bed: DestinationBed, filter: DestinationFilter): boolean {
  return (
    !bed.deleted &&
    bed.locationId !== null &&
    bed.position !== null &&
    bed.position !== undefined &&
    !filter.selectionBedIds.has(bed.id) &&
    !filter.removedIds.has(bed.id)
  );
}

function matchesQuery(destination: TransplantDestination, query: string) {
  if (query === '') return true;
  return [destination.name, destination.locationName].some((text) =>
    normalizeSearchText(text).includes(query)
  );
}

function toDestination(
  bed: DestinationBed,
  locationId: string,
  currentLocationId: string
): TransplantDestination {
  return {
    id: bed.id,
    name: bed.name,
    bedType: bed.bedType ?? null,
    locationId,
    locationName: bed.location?.name ?? '',
    placement:
      locationId === currentLocationId
        ? DESTINATION_PLACEMENTS.here
        : DESTINATION_PLACEMENTS.elsewhere
  };
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

function compareBeds(a: TransplantDestination, b: TransplantDestination) {
  return compareText(a.name, b.name) || compareText(a.id, b.id);
}

function compareGroups(
  a: TransplantDestinationGroup,
  b: TransplantDestinationGroup
): number {
  if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
  return (
    compareText(a.locationName, b.locationName) ||
    compareText(a.locationId, b.locationId)
  );
}

function collectDestinations(
  beds: readonly DestinationBed[],
  currentLocationId: string,
  filter: DestinationFilter
): readonly TransplantDestination[] {
  return beds.flatMap((bed) => {
    if (!isOffered(bed, filter) || bed.locationId === null) return [];
    const destination = toDestination(bed, bed.locationId, currentLocationId);
    return matchesQuery(destination, filter.query) ? [destination] : [];
  });
}

export function bedsOfSharedLocation(
  beds: readonly ResolvedBed[],
  { id: locationId, name }: SharedLocation
): readonly DestinationBed[] {
  return beds.map((bed) => ({
    id: bed.id,
    name: bed.name,
    bedType: bed.bedType,
    position: bed.position,
    locationId,
    location: { name }
  }));
}

export function buildDestinationGroups(
  beds: readonly DestinationBed[],
  currentLocationId: string,
  selectionBedIds: ReadonlySet<string>,
  query: string,
  removedIds: ReadonlySet<string>
): readonly TransplantDestinationGroup[] {
  const filter = {
    selectionBedIds,
    removedIds,
    query: normalizeSearchText(query)
  };
  const byLocation = new Map<string, TransplantDestination[]>();
  for (const destination of collectDestinations(
    beds,
    currentLocationId,
    filter
  )) {
    const group = byLocation.get(destination.locationId) ?? [];
    group.push(destination);
    byLocation.set(destination.locationId, group);
  }
  return [...byLocation.entries()]
    .map(([locationId, destinations]) => ({
      locationId,
      locationName: destinations[0]?.locationName ?? '',
      isCurrent: locationId === currentLocationId,
      beds: [...destinations].sort(compareBeds)
    }))
    .sort(compareGroups);
}
