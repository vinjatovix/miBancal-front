import type { NavigationTransition } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';

export type LocationViewTab = 'plano' | 'clima' | 'plagas';

export function resolveLocationViewTab(
  tabParam: string | null
): LocationViewTab {
  return tabParam === 'clima' || tabParam === 'plagas' ? tabParam : 'plano';
}

function tabOf(search: string): LocationViewTab {
  return resolveLocationViewTab(new URLSearchParams(search).get('tab'));
}

export function isLocationViewChange({
  currentLocation,
  nextLocation
}: NavigationTransition): boolean {
  if (currentLocation.pathname !== nextLocation.pathname) return true;
  return tabOf(currentLocation.search) !== tabOf(nextLocation.search);
}
