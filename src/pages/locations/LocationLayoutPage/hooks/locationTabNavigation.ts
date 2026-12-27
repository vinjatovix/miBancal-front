import type { NavigationTransition } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';

export const LOCATION_VIEW_TABS = {
  plan: 'plano',
  weather: 'clima',
  outlook: 'plagas'
} as const;

export type LocationViewTab =
  (typeof LOCATION_VIEW_TABS)[keyof typeof LOCATION_VIEW_TABS];

export function resolveLocationViewTab(
  tabParam: string | null,
  offersOutlook = true
): LocationViewTab {
  if (tabParam === LOCATION_VIEW_TABS.outlook && !offersOutlook) {
    return LOCATION_VIEW_TABS.plan;
  }
  return tabParam === LOCATION_VIEW_TABS.weather ||
    tabParam === LOCATION_VIEW_TABS.outlook
    ? tabParam
    : LOCATION_VIEW_TABS.plan;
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
