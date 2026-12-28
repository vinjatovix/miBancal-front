import {
  LOCATION_PERMISSIONS,
  type LocationPermission
} from '../../../types/Location/Location';

export function isBedInGardens(
  bed: { readonly permission?: LocationPermission },
  permission: LocationPermission | undefined
): boolean {
  return (
    permission === undefined ||
    (bed.permission ?? LOCATION_PERMISSIONS.owner) === permission
  );
}
