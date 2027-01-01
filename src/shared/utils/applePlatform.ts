const APPLE_SYSTEMS = /Mac|iPhone|iPad/;

export function isApplePlatform(): boolean {
  return APPLE_SYSTEMS.test(navigator.userAgent);
}
