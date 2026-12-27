import type { ResponseExpectation } from './deliveryExpectations.ts';
import { TECHNICAL_HOST } from './deliveryPaths.ts';

const OPEN_PATHS = ['/health', '/manifest.webmanifest', '/icons/icon-192.png'];

const CLOSED_PATHS = ['/', '/plants/', '/sw.js', '/robots.txt', '/no-existe'];

export function basicAuthorization(credentials: string): string {
  return `Basic ${Buffer.from(credentials).toString('base64')}`;
}

export function passwordExpectations(
  assetPath: string,
  commonHeaders: (path: string, host?: string) => ResponseExpectation
): ResponseExpectation[] {
  const rejected = (path: string, host?: string): ResponseExpectation => {
    const common = commonHeaders(path, host);
    return {
      ...common,
      status: 401,
      headers: {
        ...common.headers,
        'WWW-Authenticate': /^Basic /,
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow'
      },
      body: '401 Unauthorized'
    };
  };

  return [
    ...OPEN_PATHS.map((path) => ({ path, status: 200 })),
    ...[...CLOSED_PATHS, assetPath].map((path) => rejected(path)),
    rejected('/plants?x=1', TECHNICAL_HOST),
    {
      ...rejected('/'),
      authorization: basicAuthorization('nobody:wrong')
    }
  ];
}
