import { normalizeSearchText } from '../../../../shared/utils/normalizeSearchText';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { SharedLocation } from './sharedLocation';
import {
  SEEDBED_TYPE,
  type Bed,
  type BedType
} from '../../../../types/Bed/Bed';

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

export const DESTINATION_KINDS = {
  beds: 'beds',
  seedbeds: 'seedbeds',
  containers: 'containers'
} as const;

export type DestinationKind =
  (typeof DESTINATION_KINDS)[keyof typeof DESTINATION_KINDS];

const KIND_OF_TYPE: Record<BedType, DestinationKind> = {
  in_ground: DESTINATION_KINDS.beds,
  raised_bed: DESTINATION_KINDS.beds,
  container: DESTINATION_KINDS.containers,
  [SEEDBED_TYPE]: DESTINATION_KINDS.seedbeds
};

const KIND_ORDER: readonly DestinationKind[] = [
  DESTINATION_KINDS.beds,
  DESTINATION_KINDS.seedbeds,
  DESTINATION_KINDS.containers
];

export interface TransplantDestinationKindGroup {
  readonly kind: DestinationKind;
  readonly beds: readonly TransplantDestination[];
}

export interface TransplantDestinationGroup {
  readonly locationId: string;
  readonly locationName: string;
  readonly isCurrent: boolean;
  readonly kinds: readonly TransplantDestinationKindGroup[];
}

export type DestinationBed = Pick<
  Bed,
  'id' | 'name' | 'bedType' | 'locationId' | 'position'
> & {
  readonly deleted?: boolean;
  readonly location?: { readonly name: string } | null;
};

export interface DestinationQuery {
  readonly beds: readonly DestinationBed[];
  readonly currentLocationId: string;
  readonly selectionBedIds: ReadonlySet<string>;
  readonly removedIds: ReadonlySet<string>;
  readonly text: string;
  readonly selectedId: string | null;
}

export interface DestinationMatches {
  readonly groups: readonly TransplantDestinationGroup[];
  readonly hasMatches: boolean;
}

type LocatedBed = DestinationBed & { readonly locationId: string };

function isOffered(
  bed: DestinationBed,
  filter: DestinationQuery
): bed is LocatedBed {
  return (
    !bed.deleted &&
    bed.locationId !== null &&
    bed.position !== null &&
    bed.position !== undefined &&
    !filter.selectionBedIds.has(bed.id) &&
    !filter.removedIds.has(bed.id)
  );
}

function matchesText(destination: TransplantDestination, text: string) {
  return [destination.name, destination.locationName].some((name) =>
    normalizeSearchText(name).includes(text)
  );
}

function toDestination(
  bed: LocatedBed,
  currentLocationId: string
): TransplantDestination {
  const { locationId } = bed;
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

function kindOf(bedType: BedType | null): DestinationKind {
  return bedType === null ? DESTINATION_KINDS.beds : KIND_OF_TYPE[bedType];
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: 'base'
  });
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

function groupByKind(
  destinations: readonly TransplantDestination[]
): readonly TransplantDestinationKindGroup[] {
  return KIND_ORDER.map((kind) => ({
    kind,
    beds: destinations
      .filter(({ bedType }) => kindOf(bedType) === kind)
      .sort(compareBeds)
  })).filter(({ beds }) => beds.length > 0);
}

function groupByLocation(
  destinations: readonly TransplantDestination[],
  currentLocationId: string
): readonly TransplantDestinationGroup[] {
  const byLocation = new Map<string, TransplantDestination[]>();
  for (const destination of destinations) {
    const located = byLocation.get(destination.locationId) ?? [];
    located.push(destination);
    byLocation.set(destination.locationId, located);
  }
  return [...byLocation.entries()]
    .map(([locationId, located]) => ({
      locationId,
      locationName: located[0].locationName,
      isCurrent: locationId === currentLocationId,
      kinds: groupByKind(located)
    }))
    .sort(compareGroups);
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
  query: DestinationQuery
): DestinationMatches {
  const { beds, currentLocationId, selectedId } = query;
  const text = normalizeSearchText(query.text);
  const offered = beds
    .filter((bed) => isOffered(bed, query))
    .map((bed) => toDestination(bed, currentLocationId));
  const matches = offered.filter((destination) =>
    matchesText(destination, text)
  );
  const matchingIds = new Set(matches.map(({ id }) => id));
  const shown = offered.filter(
    ({ id }) => id === selectedId || matchingIds.has(id)
  );
  return {
    groups: groupByLocation(shown, currentLocationId),
    hasMatches: matches.length > 0
  };
}

export function destinationsOf(
  groups: readonly TransplantDestinationGroup[]
): readonly TransplantDestination[] {
  return groups.flatMap((group) => group.kinds.flatMap((kind) => kind.beds));
}
