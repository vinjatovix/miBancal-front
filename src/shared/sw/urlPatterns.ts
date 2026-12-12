export const API_PUBLIC_PLANTS_PATTERN =
  /^(?:https?:\/\/[^/]+)?\/api\/v\d+\/plants(?:\/[^/?#]+)?(?:\?.*)?$/;

export const NAVIGATE_FALLBACK_DENYLIST: readonly RegExp[] = [
  /^\/api/,
  /^\/\.well-known\//,
  /^[^?]*\.\w+(?:\?|$)/
];
