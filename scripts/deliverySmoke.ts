import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  createDeliveryChecker,
  type ResponseExpectation
} from './deliveryExpectations.ts';
import {
  basicAuthorization,
  passwordExpectations
} from './deliveryPasswordExpectations.ts';
import {
  BARE_DOMAIN_HOST,
  BARE_DOMAIN_REDIRECTED_PATHS,
  CATALOG_STUB_PATHS,
  contentPolicyDirectives,
  INDEXABLE_PATHS,
  LINK_PREVIEWS,
  NOINDEX_PATHS,
  NON_PRODUCTION_ROBOTS_PATHS,
  PERMISSIONS_POLICY,
  PREVIEW_FILE_PATHS,
  SITEMAP_PATHS,
  TECHNICAL_HOST
} from './deliveryPaths.ts';

const IS_PRODUCTION = process.argv.includes('--env=production');
const BASE = process.env.BASE ?? 'http://localhost:8080';
const SITE_ORIGIN = process.env.SITE_ORIGIN ?? '';
const API_URL = process.env.VITE_API_URL ?? '';
const CREDENTIALS = process.env.SMOKE_CREDENTIALS;
const IS_CLOSED = process.argv.includes('--closed');
const DIST_DIR = process.env.DIST_DIR ?? 'dist';
const PRIMARY_HOST = 'www.mibancal.app';
const PRIMARY_ORIGIN = `https://${PRIMARY_HOST}`;
const APP_SHELL = '<div id="root">';
const NO_CACHE = { 'Cache-Control': 'no-cache' };
const PLAIN_TEXT = /^text\/plain/;
const PRECACHE_CALL = 'precacheAndRoute';

const FIRST_SCRIPT_ASSET = `/assets/${
  readdirSync(join(DIST_DIR, 'assets'))
    .filter((name) => name.endsWith('.js'))
    .sort((first, second) => first.localeCompare(second))[0]
}`;

function byEnv<T>(nonProduction: T, production: T): T {
  return IS_PRODUCTION ? production : nonProduction;
}

const ENFORCED_POLICY = 'Content-Security-Policy';
const REPORT_ONLY_POLICY = 'Content-Security-Policy-Report-Only';
const POLICY_HEADER = byEnv(REPORT_ONLY_POLICY, ENFORCED_POLICY);
const OTHER_POLICY_HEADER = byEnv(ENFORCED_POLICY, REPORT_ONLY_POLICY);

const SECURITY_HEADERS = {
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
  [POLICY_HEADER]: {
    includes: contentPolicyDirectives(API_URL),
    excludes: ['unsafe-eval', 'report-uri', 'report-to']
  }
};

const appShell = (path: string, status: number): ResponseExpectation => ({
  path,
  status,
  headers: { ...NO_CACHE, 'Content-Type': /^text\/html/ },
  bodyIncludes: [APP_SHELL]
});

const missingFile = (path: string): ResponseExpectation => ({
  path,
  status: 404,
  headers: { 'Cache-Control': 'no-store', 'Content-Type': PLAIN_TEXT },
  bodyExcludes: [APP_SHELL]
});

const cached = (path: string, cacheControl: string): ResponseExpectation => ({
  path,
  status: 200,
  headers: { 'Cache-Control': cacheControl }
});

const robotsTag = (path: string, value?: string): ResponseExpectation =>
  value
    ? { path, headers: { 'X-Robots-Tag': value } }
    : { path, absentHeaders: ['X-Robots-Tag'] };

const commonHeaders = (path: string, host?: string): ResponseExpectation => ({
  path,
  host,
  headers: SECURITY_HEADERS,
  absentHeaders: ['Server', OTHER_POLICY_HEADER]
});

const appServiceWorker = (host: string): ResponseExpectation => ({
  path: '/sw.js',
  host,
  status: 200,
  headers: NO_CACHE,
  bodyIncludes: [PRECACHE_CALL],
  bodyExcludes: ['bareDomainServiceWorker', 'previews/']
});

const bareDomainExpectations: ResponseExpectation[] = byEnv(
  [
    { ...appShell('/plants', 200), host: BARE_DOMAIN_HOST },
    appServiceWorker(BARE_DOMAIN_HOST)
  ],
  [
    ...BARE_DOMAIN_REDIRECTED_PATHS.map((path) => ({
      ...commonHeaders(path, BARE_DOMAIN_HOST),
      status: 301,
      location: `${PRIMARY_ORIGIN}${path}`
    })),
    {
      path: '/health',
      host: BARE_DOMAIN_HOST,
      status: 200,
      headers: { 'Cache-Control': 'no-store' }
    },
    {
      path: '/sw.js',
      host: BARE_DOMAIN_HOST,
      status: 200,
      headers: { ...NO_CACHE, 'Content-Type': /^text\/javascript/ },
      bodyIncludes: ['registration.unregister'],
      bodyExcludes: [PRECACHE_CALL]
    },
    { ...appShell('/plants', 200), host: PRIMARY_HOST },
    appServiceWorker(PRIMARY_HOST)
  ]
);

const indexingExpectations: ResponseExpectation[] = byEnv(
  [
    ...[...NON_PRODUCTION_ROBOTS_PATHS, FIRST_SCRIPT_ASSET].map((path) =>
      robotsTag(path, 'noindex, nofollow')
    ),
    {
      path: '/robots.txt',
      status: 200,
      headers: { ...NO_CACHE, 'Content-Type': PLAIN_TEXT },
      body: 'User-agent: *\nDisallow: /\n'
    },
    {
      path: '/sitemap.xml',
      status: 404,
      headers: { 'Cache-Control': 'no-store' }
    }
  ],
  [
    ...NOINDEX_PATHS.map((path) => robotsTag(path, 'noindex')),
    ...INDEXABLE_PATHS.map((path) => robotsTag(path)),
    ...CATALOG_STUB_PATHS.map((path) => appShell(path, 200)),
    ...LINK_PREVIEWS,
    ...PREVIEW_FILE_PATHS.map(missingFile),
    {
      path: '/robots.txt',
      status: 200,
      headers: { ...NO_CACHE, 'Content-Type': PLAIN_TEXT },
      body: 'User-agent: *\nAllow: /\nSitemap: https://www.mibancal.app/sitemap.xml\n'
    },
    {
      path: '/sitemap.xml',
      status: 200,
      headers: { ...NO_CACHE, 'Content-Type': /^application\/xml/ },
      bodyIncludes: [...SITEMAP_PATHS, ...CATALOG_STUB_PATHS].map(
        (path) => `<loc>${PRIMARY_ORIGIN}${path}</loc>`
      )
    }
  ]
);

const sharedExpectations: ResponseExpectation[] = [
  { path: '/health', status: 200, headers: { 'Cache-Control': 'no-store' } },
  { method: 'HEAD', path: '/health', status: 200 },
  appShell('/', 200),
  { method: 'HEAD', path: '/', status: 200 },
  {
    path: '/plants?x=1',
    host: TECHNICAL_HOST,
    status: 301,
    location: `${SITE_ORIGIN}/plants?x=1`
  },
  { path: '/health', host: TECHNICAL_HOST, status: 200 },
  ...['/', '/plants/tomate', '/no-existe', '/no-existe.png', '/robots.txt'].map(
    (path) => commonHeaders(path)
  ),
  commonHeaders('/plants?x=1', TECHNICAL_HOST),
  missingFile('/no-existe.png'),
  missingFile('/assets/antiguo.js'),
  cached(FIRST_SCRIPT_ASSET, 'public, max-age=31536000, immutable'),
  ...['/sw.js', '/manifest.webmanifest'].map((path) =>
    cached(path, 'no-cache')
  ),
  ...['/icons/icon-192.png', '/favicon.svg'].map((path) =>
    cached(path, 'public, max-age=86400')
  ),
  { path: '/plants/', status: 301, location: '/plants' },
  { path: '/plants/?page=2', status: 301, location: '/plants?page=2' },
  ...['/plants/tomate', '/PLANTS', '/locations/1/layout'].map((path) =>
    appShell(path, 200)
  ),
  ...['/no-existe', '/beds/1', '/plants/tomate/extra'].map((path) =>
    appShell(path, 404)
  ),
  {
    path: '/.well-known/security.txt',
    status: 200,
    headers: { ...NO_CACHE, 'Content-Type': PLAIN_TEXT },
    bodyIncludes: [
      'Contact: mailto:security@mibancal.app',
      'Contact: mailto:hola@mibancal.app'
    ],
    bodyExcludes: [APP_SHELL]
  },
  {
    path: '/og-image.png',
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=86400',
      'Content-Type': 'image/png'
    }
  },
  {
    path: '/',
    bodyIncludes: ['og:image', 'twitter:card'],
    bodyExcludes: ['rel="canonical"', 'og:url']
  }
];

const { expectResponse, failures } = createDeliveryChecker(BASE);

const siteExpectations = [
  ...sharedExpectations,
  ...bareDomainExpectations,
  ...indexingExpectations
].map((expectation) => ({
  ...expectation,
  authorization: CREDENTIALS && basicAuthorization(CREDENTIALS)
}));

for (const expectation of [
  ...(IS_CLOSED || CREDENTIALS
    ? passwordExpectations(FIRST_SCRIPT_ASSET, commonHeaders)
    : []),
  ...(IS_CLOSED ? [] : siteExpectations)
]) {
  await expectResponse(expectation);
}

if (failures.length > 0) {
  console.error(`${failures.length} delivery check(s) failed`);
  process.exitCode = 1;
}
