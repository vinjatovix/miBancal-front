export const SITEMAP_PATHS = [
  '/',
  '/plants',
  '/families',
  '/anomalies',
  '/garden-inputs',
  '/plant-relations',
  '/legal',
  '/privacidad',
  '/terminos'
];

export const CATALOG_STUB_PATHS = [
  '/plants/stub-plant-001',
  '/plants/stub-plant-101',
  '/families/Stub%20Lili%C3%A1ceas',
  '/anomalies/stub-anomaly',
  '/garden-inputs/stub-garden-input'
];

export const TECHNICAL_HOST = 'dev-agro-front.up.railway.app';

export const BARE_DOMAIN_HOST = 'mibancal.app';

export const BARE_DOMAIN_REDIRECTED_PATHS = [
  '/',
  '/plants?page=2',
  '/plants/',
  '/no-existe.png',
  '/robots.txt',
  '/sitemap.xml'
];

export const NOINDEX_PATHS = [
  '/login',
  '/register',
  '/auth/github/callback',
  '/locations/1/layout',
  '/plants/new',
  '/settings',
  '/admin',
  '/offline',
  '/seeds'
];

export const INDEXABLE_PATHS = [
  '/',
  '/plants',
  '/plants/tomate',
  '/families/1',
  '/legal',
  '/terminos'
];

export const NON_PRODUCTION_ROBOTS_PATHS = [
  '/health',
  '/',
  '/plants',
  '/plants/tomate',
  '/families',
  '/anomalies',
  '/garden-inputs',
  '/plant-relations',
  '/legal',
  '/login',
  '/plants/new',
  '/settings',
  '/seeds',
  '/offline',
  '/no-existe',
  '/no-existe.png',
  '/sw.js',
  '/manifest.webmanifest',
  '/robots.txt',
  '/sitemap.xml',
  '/icons/icon-192.png',
  '/favicon.svg'
];

export const PERMISSIONS_POLICY =
  'camera=(), microphone=(), payment=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), magnetometer=(), browsing-topics=(), display-capture=(), geolocation=(self)';

export function contentPolicyDirectives(apiUrl: string): string[] {
  return [
    "default-src 'self'",
    "script-src 'self' 'sha256-",
    'https://accounts.google.com/gsi/client',
    "style-src 'self' https://accounts.google.com/gsi/style",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self' ${apiUrl} https://geocoding-api.open-meteo.com https://accounts.google.com/gsi/`,
    'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com/gsi/',
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests'
  ];
}
