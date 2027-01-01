import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../types/Location/Location';

type LocationAccess = Pick<Location, 'permission' | 'ownerUsername'>;

export function isSharedWithMe({ permission }: LocationAccess): boolean {
  return permission === LOCATION_PERMISSIONS.editor;
}

export function haveSameOwner(
  first: LocationAccess,
  second: LocationAccess
): boolean {
  return (
    isSharedWithMe(first) === isSharedWithMe(second) &&
    first.ownerUsername === second.ownerUsername
  );
}
